<?php
/**
 * Importer of version 3 grids (SPEC 13). Reads the options of version 3 (never changes them), makes 4.0 grids, and
 * keeps the old [media_boxes id="…"] shortcodes working once version 3 is deactivated.
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes;

defined( 'ABSPATH' ) || exit;

final class V3Import {

	public const PORTFOLIOS = 'media_boxes_portfolios';
	public const SKINS      = 'media_boxes_skins';
	public const MAP        = 'mbwp_v3_map';      // shortcode_id => grid id.
	public const IMPORTED   = 'mbwp_v3_imported'; // version 3 uniqid => grid id.
	public const OLD_TAG    = 'media_boxes';

	public static function register_hooks(): void {
		// Version 3 registers its shortcode when it loads, before init; only an inactive version 3 leaves the tag free.
		add_action(
			'init',
			static function () {
				if ( ! shortcode_exists( self::OLD_TAG ) && get_option( self::MAP ) ) {
					add_shortcode( self::OLD_TAG, array( self::class, 'old_shortcode' ) );
				}
			},
			20
		);
	}

	/** [media_boxes id="portfolio"] after version 3 is gone: the grid imported from it. */
	public static function old_shortcode( $atts ): string {
		$atts = shortcode_atts( array( 'id' => '' ), (array) $atts, self::OLD_TAG );
		$map  = (array) get_option( self::MAP, array() );
		$id   = (int) ( $map[ sanitize_key( (string) $atts['id'] ) ] ?? 0 );
		if ( $id && Grid::find( $id ) ) {
			return Shortcode::wrap( Renderer::render( $id ) );
		}
		return current_user_can( Plugin::capability() )
			/* translators: %s: a version 3 shortcode id. */
			? '<p class="mbwp-notice">' . esc_html( sprintf( __( 'The Media Boxes version 3 grid "%s" was not imported. Import it in Media Boxes › Grids.', 'castle-media-boxes' ), (string) $atts['id'] ) ) . '</p>'
			: '';
	}

	// ------------------------------------------------------------------ reading version 3

	/** Version 3 grids, keyed by uniqid. */
	public static function portfolios(): array {
		return self::keyed( get_option( self::PORTFOLIOS ) );
	}

	private static function skins(): array {
		return self::keyed( get_option( self::SKINS ) );
	}

	private static function keyed( $list ): array {
		$out = array();
		foreach ( is_array( $list ) ? $list : array() as $key => $row ) {
			if ( is_array( $row ) ) {
				$id         = (string) ( $row['uniqid'] ?? $key );
				$out[ $id ] = $row;
			}
		}
		return $out;
	}

	/** The list the panel shows: what each version 3 grid holds and whether it was imported. */
	public static function summary(): array {
		$imported = (array) get_option( self::IMPORTED, array() );
		$out      = array();
		foreach ( self::portfolios() as $uniqid => $p ) {
			$type = (string) ( $p['post_type'] ?? 'post' );
			if ( 'custom-media-gallery' === $type ) {
				$kind   = 'media';
				$detail = count( self::gallery_items( $p ) );
			} else {
				$kind   = 'product' === $type ? 'woocommerce' : 'posts';
				$object = get_post_type_object( $type );
				$detail = $object ? $object->labels->name : $type;
			}
			$grid  = (int) ( $imported[ $uniqid ] ?? 0 );
			$out[] = array(
				'id'        => (string) $uniqid,
				'name'      => self::text( $p['name'] ?? '' ),
				'shortcode' => '[' . self::OLD_TAG . ' id="' . sanitize_key( (string) ( $p['shortcode_id'] ?? '' ) ) . '"]',
				'kind'      => $kind,
				'detail'    => $detail,
				'grid'      => $grid && Grid::find( $grid ) ? $grid : 0,
			);
		}
		return $out;
	}

	private static function text( $value ): string {
		return sanitize_text_field( stripslashes( (string) $value ) );
	}

	private static function gallery_items( array $p ): array {
		$g = json_decode( stripslashes( (string) ( $p['custom_media_gallery'] ?? '' ) ), true );
		if ( ! is_array( $g ) ) {
			$g = json_decode( (string) ( $p['custom_media_gallery'] ?? '' ), true );
		}
		return is_array( $g['items'] ?? null ) ? $g['items'] : array();
	}

	private static function gallery_categories( array $p ): array {
		$g = json_decode( stripslashes( (string) ( $p['custom_media_gallery'] ?? '' ) ), true );
		if ( ! is_array( $g ) ) {
			$g = json_decode( (string) ( $p['custom_media_gallery'] ?? '' ), true );
		}
		$out = array();
		foreach ( is_array( $g['categories'] ?? null ) ? $g['categories'] : array() as $c ) {
			if ( isset( $c['id'], $c['category'] ) ) {
				$out[ (string) $c['id'] ] = self::text( $c['category'] );
			}
		}
		return $out;
	}

	// ------------------------------------------------------------------ importing

	/**
	 * Imports the given version 3 grids (uniqids). Each becomes a new grid; its shortcode points to it.
	 *
	 * @return array[] one { id, name, grid, notes } per grid.
	 */
	public static function import( array $ids ): array {
		$all    = self::portfolios();
		$skins  = self::skins();
		$map    = (array) get_option( self::MAP, array() );
		$done   = (array) get_option( self::IMPORTED, array() );
		$result = array();
		foreach ( array_slice( array_unique( array_map( 'strval', $ids ) ), 0, 200 ) as $uniqid ) {
			if ( ! isset( $all[ $uniqid ] ) ) {
				continue;
			}
			$p                = $all[ $uniqid ];
			[ $config, $notes ] = self::convert( $p, $skins );
			$name             = self::text( $p['name'] ?? '' );
			$grid             = Grid::save( $config, '' !== $name ? $name : __( 'Grid from Media Boxes version 3', 'castle-media-boxes' ) );
			if ( is_wp_error( $grid ) ) {
				$result[] = array(
					'id'    => $uniqid,
					'name'  => $name,
					'grid'  => 0,
					'notes' => array( $grid->get_error_message() ),
				);
				continue;
			}
			$done[ $uniqid ] = $grid;
			$sc              = sanitize_key( (string) ( $p['shortcode_id'] ?? '' ) );
			if ( '' !== $sc ) {
				$map[ $sc ] = $grid;
			}
			$result[] = array(
				'id'    => $uniqid,
				'name'  => $name,
				'grid'  => $grid,
				'notes' => $notes,
			);
		}
		update_option( self::MAP, $map, false );
		update_option( self::IMPORTED, $done, false );
		return $result;
	}

	/**
	 * One version 3 grid -> a 4.0 config (before Grid::sanitize) and the notes on what was left out.
	 *
	 * @return array{0: array, 1: string[]}
	 */
	public static function convert( array $p, array $skins ): array {
		$notes = array();
		$v     = static fn( string $key, $default = '' ) => $p[ $key ] ?? $default;
		$on    = static fn( string $key ) => in_array( (string) ( $p[ $key ] ?? '' ), array( '1', 'yes', 'true' ), true );

		// ---- source
		$type = (string) $v( 'post_type', 'post' );
		if ( 'custom-media-gallery' === $type ) {
			[ $source, $more ] = self::media_source( $p );
			$notes             = array_merge( $notes, $more );
		} else {
			$known = 'product' !== $type; // products are a source of Media Boxes Pro.
			if ( ! $known ) {
				$notes[] = __( 'Products need Media Boxes Pro; the grid shows blog posts until then.', 'castle-media-boxes' );
				$type    = 'post';
			}
			$exists = post_type_exists( $type );
			if ( ! $exists ) {
				/* translators: %s: a post type name. */
				$notes[] = sprintf( __( 'The post type "%s" is not registered on this site now, so the grid is empty. It fills again when the theme or plugin that adds it is active, or choose another in the Content tab.', 'castle-media-boxes' ), $type );
			}
			$taxonomy = '';
			$terms    = array();
			foreach ( (array) $v( 'post_categories', array() ) as $row ) {
				[ $tax, $term ] = array_pad( explode( '||', (string) $row ), 2, '' );
				if ( '' === $taxonomy && taxonomy_exists( $tax ) ) {
					$taxonomy = $tax;
				}
				if ( $tax === $taxonomy && term_exists( (int) $term, $tax ) ) {
					$terms[] = (int) $term;
				}
			}
			if ( '' === $taxonomy ) {
				$taxes    = get_object_taxonomies( $type );
				$taxonomy = in_array( 'category', $taxes, true ) ? 'category' : (string) ( $taxes[0] ?? '' );
			}
			$orderby = array(
				'date'          => 'date',
				'title'         => 'title',
				'name'          => 'title',
				'modified'      => 'modified',
				'comment_count' => 'comment_count',
				'rand'          => 'rand',
				'menu_order'    => 'menu_order',
			)[ (string) $v( 'order_by', 'date' ) ] ?? 'date';
			$limit   = (int) $v( 'number_posts', 0 );
			$source  = array(
				'type'     => 'posts',
				'postType' => $type,
				'taxonomy' => $taxonomy,
				'terms'    => $terms,
				'orderby'  => $orderby,
				'order'    => 'DESC' === strtoupper( (string) $v( 'order', 'DESC' ) ) ? 'DESC' : 'ASC',
				'limit'    => $limit > 0 ? min( Grid::LIMIT_MAX, $limit ) : Grid::LIMIT_MAX,
			);
			$count = self::post_settings( $type );
			if ( $count ) {
				/* translators: %d: number of entries. */
				$notes[] = sprintf( _n( 'The version 3 settings of %d entry (link, video, size or gallery) were copied to it.', 'The version 3 settings of %d entries (link, video, size or gallery) were copied to them.', $count, 'castle-media-boxes' ), $count );
			}
		}

		// ---- layout and loading
		$gap     = max( 0, (int) $v( 'horizontal_space', 16 ) );
		$options = array(
			'columns' => max( 1, min( 12, (int) $v( 'columns', 4 ) ) ),
			'gap'     => $gap,
			'load'    => array(
				'mode'    => 'button',
				'initial' => max( 1, (int) $v( 'boxes_to_load_start', 12 ) ),
				'step'    => max( 1, (int) $v( 'boxes_to_load', 8 ) ),
			),
		);
		$w = (float) $v( 'thumbnail_width', 0 );
		$h = (float) $v( 'thumbnail_height', 0 );
		if ( $w > 0 && $h > 0 ) {
			$options['layout']      = 'grid';
			$options['aspectRatio'] = round( $w / $h, 4 );
		} else {
			$options['layout'] = 'masonry';
		}
		if ( $on( 'enable_responsivity' ) && is_array( $p['resolutions'] ?? null ) ) {
			$bps = array();
			foreach ( $p['resolutions'] as $r ) {
				if ( is_array( $r ) && (int) ( $r['maximum_width'] ?? 0 ) > 0 ) {
					$bps[] = array(
						'maxWidth' => (int) $r['maximum_width'],
						'columns'  => max( 1, min( 12, (int) ( $r['columns'] ?? 1 ) ) ),
						'gap'      => max( 0, (int) ( $r['horizontal_space'] ?? $gap ) ),
					);
				}
			}
			if ( $bps ) {
				$options['breakpoints'] = $bps;
			}
		}

		// ---- hover and lightbox
		$effect = (string) $v( 'overlay_effect', 'fade' );
		$hover  = match ( true ) {
			str_starts_with( $effect, 'reveal' )         => 'reveal',
			str_starts_with( $effect, 'push-up' )        => 'slide-up',
			str_starts_with( $effect, 'push-down' )      => 'slide-down',
			str_starts_with( $effect, 'direction-aware' ) => 'direction',
			'direction-right' === $effect                => 'slide-right',
			'direction-left' === $effect                 => 'slide-left',
			'direction-top' === $effect                  => 'slide-down',
			'direction-bottom' === $effect               => 'slide-up',
			default                                      => 'fade',
		};
		$options['hover']    = array(
			'overlay' => $hover,
			'image'   => 'zoom',
		);
		$fancy               = 'fancybox' === $v( 'popup', 'fancybox' );
		$options['lightbox'] = array(
			'enabled'    => true,
			'thumbnails' => $fancy ? $on( 'fancyb_btn_thumbs' ) : false,
			'slideshow'  => array( 'enabled' => $fancy ? $on( 'fancyb_btn_slideshow' ) : false ),
			'fullscreen' => $fancy ? $on( 'fancyb_btn_fullscreen' ) : false,
		);
		$options['deepLink'] = array(
			'filter'   => $on( 'deep_linking_filter' ),
			'search'   => $on( 'deep_linking_search' ),
			'lightbox' => $on( 'deep_linking_popup' ),
		);

		// ---- filters, search and sorting: whatever sits in a drop zone
		$zone = array();
		foreach ( $p as $key => $value ) {
			if ( str_starts_with( (string) $key, 'drop_zone_' ) && is_array( $value ) ) {
				$zone = array_merge( $zone, array_map( 'strval', $value ) );
			}
		}
		$filters = array_values( array_filter( $zone, static fn( $z ) => str_starts_with( $z, 'filter_' ) ) );
		if ( $filters ) {
			$first              = (array) ( $p['filters'][ $filters[0] ] ?? array() );
			$options['filters'] = array(
				array(
					'group' => 'category',
					'ui'    => 'inline' === ( $first['filter_layout'] ?? 'inline' ) ? 'pills' : 'select',
				),
			);
			$options['filterLogic'] = 'OR' === strtoupper( (string) $v( 'multiple_filter_logic', 'AND' ) ) ? 'or' : 'and';
			// Version 3 could show several filter groups. The later groups join the category filter.
			$merged = count( $filters ) > 1;
			if ( $merged ) {
				$notes[] = __( 'Version 3 had several filter groups on the same kind of terms; they are one category filter now.', 'castle-media-boxes' );
			}
		} else {
			$options['filters'] = array();
		}
		$wants_search = in_array( 'search', $zone, true );
		$wants_sort   = in_array( 'sorting', $zone, true );
		$left_out     = $wants_search || $wants_sort;
		if ( $left_out ) {
			$notes[] = __( 'Search and sorting need Media Boxes Pro.', 'castle-media-boxes' );
		}

		// ---- skin
		[ $skin, $fields, $design, $actions, $more ] = self::skin( $skins[ (string) $v( 'skin', '' ) ] ?? null, $on( 'overlay_always_visible' ) );
		$notes                                       = array_merge( $notes, $more );
		$options['skin']                             = $skin;

		$link = match ( (string) $v( 'thumbnail_link', 'to_popup' ) ) {
			'to_popup'     => 'lightbox',
			'to_post_page' => 'link',
			default        => in_array( 'open_popup', $actions, true ) ? 'lightbox' : ( in_array( 'link_to', $actions, true ) ? 'link' : 'none' ),
		};
		$sizes = array_merge( get_intermediate_image_sizes(), array( 'full' ) );
		$item  = array(
			'fields'    => $fields,
			'link'      => $link,
			'thumbSize' => in_array( $v( 'thumbnail_size', '' ), $sizes, true ) ? (string) $v( 'thumbnail_size' ) : 'medium_large',
			'imageSize' => in_array( $v( 'popup_size', '' ), $sizes, true ) ? (string) $v( 'popup_size' ) : 'large',
		);

		$config = array(
			'source'  => $source,
			'options' => $options,
			'item'    => $item,
			'design'  => $design,
		);

		// SPEC 13 / 8.8: version 3 CSS used other class names, so its rules would do nothing here.
		$old_css = trim( (string) $v( 'css', '' ) . "\n" . (string) $v( 'load_more_button_css', '' ) );
		if ( '' !== $old_css ) {
			$note = __( 'Its custom CSS is not imported: version 3 used other class names. Give the grid a class name in the Advanced tab and write the new rules in the Additional CSS of WordPress.', 'castle-media-boxes' );
			$notes[] = $note;
		}

		return array( $config, $notes );
	}

	/** A custom media gallery: its images in order, their categories as media categories. */
	private static function media_source( array $p ): array {
		$notes = array();
		$cats  = self::gallery_categories( $p );
		$terms = array();
		foreach ( $cats as $key => $name ) {
			if ( '' === $name ) {
				continue;
			}
			$found         = term_exists( $name, GridPostType::MEDIA_TAX );
			$found         = $found ? $found : wp_insert_term( $name, GridPostType::MEDIA_TAX );
			$terms[ $key ] = is_array( $found ) ? (int) $found['term_id'] : 0;
		}
		$ids       = array();
		$overrides = array();
		$missing   = 0;
		foreach ( self::gallery_items( $p ) as $row ) {
			$id = (int) ( $row['id'] ?? 0 );
			if ( ! $id || 'attachment' !== get_post_type( $id ) ) {
				++$missing;
				continue;
			}
			$ids[] = $id;
			$add   = array();
			foreach ( (array) ( $row['categories'] ?? array() ) as $c ) {
				if ( ! empty( $terms[ (string) $c ] ) ) {
					$add[] = $terms[ (string) $c ];
				}
			}
			if ( $add ) {
				wp_set_object_terms( $id, $add, GridPostType::MEDIA_TAX, true );
			}
			$o = self::item_settings( $id );
			if ( $o ) {
				$overrides[ $id ] = $o;
			}
		}
		if ( $missing ) {
			/* translators: %d: number of images. */
			$notes[] = sprintf( _n( '%d image is no longer in the media library.', '%d images are no longer in the media library.', $missing, 'castle-media-boxes' ), $missing );
		}
		if ( $cats ) {
			$notes[] = __( 'The gallery\'s categories are now media categories, shared by all grids.', 'castle-media-boxes' );
		}
		return array(
			array(
				'type'      => 'media',
				'ids'       => $ids,
				'overrides' => $overrides,
			),
			$notes,
		);
	}

	/** Version 3 per-entry settings of one post or attachment, as 4.0 item settings (SPEC 8.3), or []. */
	private static function item_settings( int $id ): array {
		$meta = static fn( string $key ) => trim( (string) get_post_meta( $id, 'media_boxes_' . $key, true ) );
		$o    = array();
		if ( '' !== $meta( 'post_link' ) ) {
			$o['link'] = $meta( 'post_link' );
		}
		if ( 'iframe' === $meta( 'popup_type' ) && '' !== $meta( 'popup_url' ) ) {
			$o['video'] = $meta( 'popup_url' );
		}
		$cols = (int) $meta( 'how_many_columns' );
		if ( $cols > 1 ) {
			$o['cols'] = min( 4, $cols );
		}
		$gallery = array();
		foreach ( preg_split( '/\s*,\s*/', $meta( 'popup_additional_urls' ) ) ?: array() as $url ) {
			$att = '' !== $url ? attachment_url_to_postid( esc_url_raw( $url ) ) : 0;
			if ( $att ) {
				$gallery[] = $att;
			}
		}
		if ( $gallery ) {
			$o['gallery'] = $gallery;
		}
		return $o ? ItemOverrides::sanitize( $o ) : array();
	}

	/** Copies version 3 per-entry settings of a post type to `_mbwp_item`, where an entry has none. Returns how many. */
	private static function post_settings( string $type ): int {
		$ids   = get_posts(
			array(
				'post_type'      => $type,
				'post_status'    => 'any',
				'fields'         => 'ids',
				'posts_per_page' => 2000,
				'meta_query'     => array( // phpcs:ignore WordPress.DB.SlowDBQuery
					'relation' => 'OR',
					array( 'key' => 'media_boxes_post_link', 'compare' => 'EXISTS' ),
					array( 'key' => 'media_boxes_popup_url', 'compare' => 'EXISTS' ),
					array( 'key' => 'media_boxes_how_many_columns', 'compare' => 'EXISTS' ),
					array( 'key' => 'media_boxes_popup_additional_urls', 'compare' => 'EXISTS' ),
				),
			)
		);
		$count = 0;
		foreach ( $ids as $id ) {
			if ( ! empty( get_post_meta( $id, ItemOverrides::META, true ) ) ) {
				continue; // the entry has its own 4.0 settings already.
			}
			$o = self::item_settings( (int) $id );
			if ( $o ) {
				update_post_meta( $id, ItemOverrides::META, $o );
				++$count;
			}
		}
		return $count;
	}

	/**
	 * A version 3 skin -> item style, fields, card design, the actions its items have, notes.
	 *
	 * @return array{0: string, 1: string[], 2: array, 3: string[], 4: string[]}
	 */
	private static function skin( ?array $skin, bool $always ): array {
		$fields  = array( 'title', 'category' );
		$design  = array();
		$notes   = array();
		$actions = array();
		if ( ! $skin ) {
			return array( $always ? 'overlay' : 'card', $fields, $design, $actions, $notes );
		}
		$vars    = array(
			'post_title'      => 'title',
			'post_content'    => 'text',
			'post_excerpt'    => 'text',
			'post_date'       => 'date',
			'post_author'     => 'author',
			'post_categories' => 'category',
		);
		$zone    = static fn( string $key ) => is_array( $skin[ $key ] ?? null ) ? $skin[ $key ] : array();
		$content = $zone( 'drop_zone_content' );
		$overlay = $zone( 'drop_zone_overlay' );
		$found   = array();
		$dropped = 0;
		foreach ( array( $content, $overlay ) as $i => $items ) {
			foreach ( $items as $el ) {
				if ( ! is_array( $el ) ) {
					continue;
				}
				$actions[] = (string) ( $el['action'] ?? '' );
				if ( ! is_string( $el['output'] ?? '' ) ) {
					++$dropped; // an icon.
					continue;
				}
				$out = (string) ( $el['output'] ?? '' );
				if ( preg_match_all( '/\{\{(\w+)\}\}/', $out, $m ) ) {
					foreach ( $m[1] as $var ) {
						if ( isset( $vars[ $var ] ) ) {
							$found[] = $vars[ $var ];
						}
					}
				} elseif ( 0 === $i && 'text' === ( $el['type'] ?? '' ) && 'link_to' === ( $el['action'] ?? '' ) && 'post_page' === ( $el['link_to'] ?? '' ) ) {
					$design['button'] = array(
						'show'  => true,
						'label' => mb_substr( self::text( $out ), 0, 40 ),
					);
				} else {
					++$dropped;
				}
			}
		}
		if ( $found ) {
			$fields = array_values( array_unique( $found ) );
		}
		$show_content = '0' !== (string) ( $skin['content_show'] ?? '1' ) && $content;
		$show_overlay = '0' !== (string) ( $skin['overlay_show'] ?? '1' ) && $overlay;
		if ( $show_content ) {
			$bg   = self::color( (string) ( $skin['content_background_color'] ?? '' ) );
			$name = $bg && ! $bg['clear'] ? 'card' : 'plain';
			if ( $bg && ! $bg['clear'] ) {
				$design['tokens']['surface'] = $bg['hex'];
			}
			if ( 'center' === ( $skin['content_text_align'] ?? '' ) ) {
				$design['align'] = 'center';
			}
		} elseif ( $show_overlay ) {
			$name = $always ? 'overlay' : 'hover';
			if ( 'center' === ( $skin['overlay_text_align'] ?? '' ) ) {
				$design['align'] = 'center';
			}
		} else {
			$name = 'image';
		}
		$veil = self::color( (string) ( $skin['overlay_background_color'] ?? '' ) );
		if ( $veil && ! $veil['clear'] ) {
			$design['tokens']['overlay']        = $veil['hex'];
			$design['tokens']['overlayOpacity'] = $veil['alpha'];
		}
		if ( $dropped ) {
			$notes[] = __( 'Icons and fixed texts of the version 3 skin are not carried over.', 'castle-media-boxes' );
		}
		return array( $name, $fields, $design, $actions, $notes );
	}

	/** A version 3 color (hex or rgba()) -> { hex, alpha 0-100, clear }. */
	private static function color( string $value ): ?array {
		$value = trim( $value );
		if ( '' === $value || 'transparent' === strtolower( $value ) ) {
			return array(
				'hex'   => '#000000',
				'alpha' => 0,
				'clear' => true,
			);
		}
		$hex = sanitize_hex_color( $value );
		if ( $hex ) {
			return array(
				'hex'   => $hex,
				'alpha' => 100,
				'clear' => false,
			);
		}
		if ( preg_match( '/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+))?\s*\)/i', $value, $m ) ) {
			$alpha = isset( $m[4] ) ? (float) $m[4] : 1.0;
			return array(
				'hex'   => sprintf( '#%02x%02x%02x', min( 255, (int) $m[1] ), min( 255, (int) $m[2] ), min( 255, (int) $m[3] ) ),
				'alpha' => (int) round( $alpha * 100 ),
				'clear' => $alpha < 0.05,
			);
		}
		return null;
	}
}
