<?php
/**
 * A grid's configuration: defaults, sanitizing, loading and saving.
 *
 * The `options` part mirrors the engine DEFAULTS (../media-boxes/docs/SPEC.md, section 4). Only the keys listed in
 * options_schema() are kept, and every value is checked against its type, so a config can be printed safely.
 *
 * All the editions of the plugin share the same saved grids. This file only cleans and keeps that data, so it accepts
 * the values of every edition: opening or saving a grid never loses settings. What an edition does with a grid is in
 * the renderer, the sources and the engine; a value they do not know falls back to the default there.
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes;

defined( 'ABSPATH' ) || exit;

final class Grid {

	/** Most items a posts or products source may list (section 4.2: past the first page they load from the server). */
	public const LIMIT_MAX = 1000;

	public const ORDERBY = array( 'date', 'title', 'menu_order', 'modified', 'rand', 'comment_count', 'include', 'meta' );

	public const META_COMPARE = array( '=', '!=', '>', '>=', '<', '<=', 'LIKE', 'NOT LIKE', 'EXISTS', 'NOT EXISTS' );

	public const CONFIG_VERSION = 1;

	public function __construct(
		public readonly int $id,
		public readonly string $title,
		public readonly array $config,
	) {}

	/** Load a published grid, or null. */
	public static function find( int $id ): ?self {
		$post = get_post( $id );
		if ( ! $post || GridPostType::POST_TYPE !== $post->post_type || 'publish' !== $post->post_status ) {
			return null;
		}
		$raw    = get_post_meta( $id, GridPostType::META, true );
		$config = is_string( $raw ) && '' !== $raw ? json_decode( $raw, true ) : array();
		return new self( $id, $post->post_title, self::sanitize( is_array( $config ) ? $config : array() ) );
	}

	/** The saved config of any grid (published or not), sanitized; empty when there is none. */
	private static function stored( int $id ): array {
		$raw    = get_post_meta( $id, GridPostType::META, true );
		$config = is_string( $raw ) && '' !== $raw ? json_decode( $raw, true ) : array();
		return is_array( $config ) ? self::sanitize( $config ) : array();
	}

	/** Create or update a grid. Returns the post id or a WP_Error. */
	public static function save( array $config, string $title, int $id = 0 ): int|\WP_Error {
		$postarr = array(
			'post_type'   => GridPostType::POST_TYPE,
			'post_status' => 'publish',
			'post_title'  => sanitize_text_field( $title ),
		);
		if ( $id ) {
			$postarr['ID'] = $id;
		}
		$id = $id ? wp_update_post( $postarr, true ) : wp_insert_post( $postarr, true );
		if ( is_wp_error( $id ) ) {
			return $id;
		}
		update_post_meta( $id, GridPostType::META, wp_slash( wp_json_encode( self::sanitize( $config ) ) ) );
		return $id;
	}

	public static function defaults(): array {
		return array(
			'version' => self::CONFIG_VERSION,
			'source'  => array(
				'type' => 'media',
				'ids'  => array(),
			),
			'options' => array(),
			'item'    => array(
				'fields'    => array( 'title', 'category' ),
				'link'      => 'lightbox',
				'imageSize' => 'large',
				'thumbSize' => 'medium_large',
			),
			'design'  => array(
				'order'  => self::PARTS,
				'align'  => 'start',
				'tokens' => array(),
				'zones'  => array(
					'category' => 'content',
					'meta'     => 'content',
				),
				'badges' => array(
					'sale'         => true,
					'featured'     => false,
					'new'          => false,
					'newDays'      => 14,
					'saleText'     => '',
					'featuredText' => '',
					'newText'      => '',
				),
				'button'     => array(
					'show'   => false,
					'label'  => '',
					'action' => 'link',
				),
				'termColors' => array(
					'labels' => true,
					'accent' => false,
				),
				// SPEC 8.11: a dark grid paints its own background, so it reads on a light page too.
				'backdrop'   => true,
				// SPEC 4.3: the album cards of a folders grid, apart from the photo cards.
				'album'      => array(
					'look'        => 'stack',
					'text'        => 'over',
					'align'       => 'start',
					'counts'      => true,
					'description' => true,
					'nameSize'    => 0,
					'color'       => '',
				),
			),
			'advanced' => array(
				'class' => '',
			),
		);
	}

	/**
	 * SPEC 8.9: the filter group of a taxonomy (`post_tag` -> `post-tag`), prefixed with `tax-` when the name is one
	 * the items already use as a data attribute.
	 */
	public static function tax_group( string $taxonomy ): string {
		$group = trim( str_replace( '_', '-', sanitize_key( $taxonomy ) ), '-' );
		$taken = array( 'category', 'id', 'date', 'cols', 'rows', 'price', 'rating', 'title', 'type', 'src', 'srcset', 'sizes', 'duration', 'play' );
		return ( in_array( $group, $taken, true ) || str_starts_with( $group, 'mb' ) || ! preg_match( '/^[a-z]/', $group ) ) ? 'tax-' . $group : $group;
	}

	/**
	 * SPEC 8.8. Class: up to 5 class names.
	 */
	public static function sanitize_advanced( array $advanced ): array {
		$out = self::defaults()['advanced'];
		if ( isset( $advanced['class'] ) && is_string( $advanced['class'] ) ) {
			$names        = array_filter( array_map( 'sanitize_html_class', preg_split( '/\s+/', $advanced['class'] ) ) );
			$out['class'] = implode( ' ', array_slice( array_values( array_unique( $names ) ), 0, 5 ) );
		}
		return $out;
	}

	/** Content parts a card can order (SPEC 8.1). */
	public const PARTS = array( 'category', 'title', 'text', 'meta', 'button' );

	/**
	 * Engine options the plugin accepts. A list is an enum, 'int' / 'number' / 'bool' / 'string' a scalar type,
	 * an array of those a nested object. Keys that are not here are dropped.
	 */
	public static function options_schema(): array {
		return array(
			'layout'         => array( 'grid', 'masonry', 'justified', 'mosaic', 'carousel' ),
			'columns'        => 'columns',
			'minColumnWidth' => 'int',
			'gap'            => 'int',
			'aspectRatio'    => 'ratio',
			'rowHeight'      => 'int',
			'lastRow'        => array( 'left', 'justify', 'hide' ),
			'mosaicPattern'  => array( 'auto', 'none' ),
			'carousel'       => array(
				'arrows'   => 'bool',
				'peek'     => 'peek',
				'autoplay' => 'int',
			),
			'breakpoints'    => 'breakpoints',
			'skin'           => array( 'card', 'plain', 'caption', 'overlay', 'hover', 'image' ),
			'hover'          => array(
				'overlay' => array( 'none', 'fade', 'slide-up', 'slide-down', 'slide-left', 'slide-right', 'reveal', 'zoom', 'blur', 'direction' ),
				'image'   => array( 'none', 'zoom', 'zoom-out', 'grayscale', 'color', 'blur', 'tilt' ),
			),
			'enter'          => array( 'none', 'fade', 'fade-up', 'scale', 'flip' ),
			'stagger'        => 'int',
			'duration'       => 'int',
			'load'           => array(
				'mode'    => array( 'all', 'button', 'scroll', 'pages' ),
				'initial' => 'int',
				'step'    => 'int',
			),
			'filters'        => 'filters',
			'filterLogic'    => array( 'and', 'or' ),
			'search'         => 'search',
			'sort'           => 'sort',
			'deepLink'       => array(
				'filter'   => 'bool',
				'search'   => 'bool',
				'lightbox' => 'bool',
			),
			'lightbox'       => array(
				'enabled'       => 'bool',
				'loop'          => 'bool',
				'counter'       => 'bool',
				'captions'      => 'bool',
				'thumbnails'    => 'bool',
				'zoom'          => 'bool',
				'slideshow'     => array(
					'enabled'   => 'bool',
					'autoStart' => 'bool',
					'interval'  => 'int',
				),
				'fullscreen'    => 'bool',
				'download'      => 'bool',
				'share'         => 'bool',
				'transition'    => array( 'slide', 'fade' ),
				'openAnimation' => array( 'zoom', 'fade' ),
				'swipeToClose'  => 'bool',
				'scope'         => array( 'filtered', 'all' ),
				'motion'        => array( 'spring', 'ease' ),
			),
			'theme'          => array( 'light', 'dark', 'auto' ),
			'videoBadge'     => 'bool',
			'showTerms'      => 'showTerms',
			'i18n'           => 'i18n',
		);
	}

	public static function sanitize( array $config ): array {
		$defaults = self::defaults();
		$out      = $defaults;

		$source = isset( $config['source'] ) && is_array( $config['source'] ) ? $config['source'] : array();
		$out['source'] = self::sanitize_source( $source );

		$options        = isset( $config['options'] ) && is_array( $config['options'] ) ? $config['options'] : array();
		$out['options'] = self::sanitize_object( $options, self::options_schema() );

		$item = isset( $config['item'] ) && is_array( $config['item'] ) ? $config['item'] : array();
		if ( isset( $item['fields'] ) && is_array( $item['fields'] ) ) {
			$allowed              = array( 'title', 'text', 'category', 'date', 'price', 'rating', 'author' );
			$out['item']['fields'] = array_values( array_intersect( array_map( 'strval', $item['fields'] ), $allowed ) );
		}
		if ( isset( $item['link'] ) && in_array( $item['link'], array( 'lightbox', 'link', 'none' ), true ) ) {
			$out['item']['link'] = $item['link'];
		}
		foreach ( array( 'imageSize', 'thumbSize' ) as $key ) {
			if ( isset( $item[ $key ] ) && is_string( $item[ $key ] ) ) {
				$out['item'][ $key ] = sanitize_key( $item[ $key ] );
			}
		}
		$design        = isset( $config['design'] ) && is_array( $config['design'] ) ? $config['design'] : array();
		$out['design'] = self::sanitize_design( $design );
		$advanced        = isset( $config['advanced'] ) && is_array( $config['advanced'] ) ? $config['advanced'] : array();
		$out['advanced'] = self::sanitize_advanced( $advanced );
		return $out;
	}

	/** SPEC 8.1. Colours must be hex, numbers are clamped; anything else is dropped. */
	public static function sanitize_design( array $design ): array {
		$out = self::defaults()['design'];
		if ( isset( $design['order'] ) && is_array( $design['order'] ) ) {
			$order        = array_values( array_unique( array_intersect( array_map( 'strval', $design['order'] ), self::PARTS ) ) );
			$out['order'] = array_merge( $order, array_values( array_diff( self::PARTS, $order ) ) );
		}
		if ( isset( $design['align'] ) && in_array( $design['align'], array( 'start', 'center' ), true ) ) {
			$out['align'] = $design['align'];
		}
		// The card style last applied (built-in id, or "u-" + a saved style's id), so the panel can say
		// "based on …" once the card changes. Only the admin reads it.
		if ( isset( $design['style'] ) && is_string( $design['style'] ) && '' !== sanitize_key( $design['style'] ) ) {
			$out['style'] = substr( sanitize_key( $design['style'] ), 0, 64 );
		}
		$tokens = isset( $design['tokens'] ) && is_array( $design['tokens'] ) ? $design['tokens'] : array();
		foreach ( array( 'accent', 'text', 'textMuted', 'surface', 'placeholder', 'overlay' ) as $key ) {
			$hex = isset( $tokens[ $key ] ) && is_string( $tokens[ $key ] ) ? sanitize_hex_color( $tokens[ $key ] ) : null;
			if ( $hex ) {
				$out['tokens'][ $key ] = $hex;
			}
		}
		$ranges = array(
			'overlayOpacity' => array( 0, 100 ),
			'radius'         => array( 0, 40 ),
			'titleSize'      => array( 12, 40 ),
			'contentPad'     => array( 0, 40 ),
		);
		foreach ( $ranges as $key => [ $min, $max ] ) {
			if ( isset( $tokens[ $key ] ) && is_numeric( $tokens[ $key ] ) ) {
				$out['tokens'][ $key ] = max( $min, min( $max, (int) $tokens[ $key ] ) );
			}
		}
		if ( isset( $tokens['shadow'] ) && in_array( $tokens['shadow'], array( 'none', 'soft', 'strong' ), true ) ) {
			$out['tokens']['shadow'] = $tokens['shadow'];
		}
		if ( isset( $tokens['titleWeight'] ) && in_array( (int) $tokens['titleWeight'], array( 400, 500, 600, 700 ), true ) ) {
			$out['tokens']['titleWeight'] = (int) $tokens['titleWeight'];
		}
		if ( isset( $tokens['labelsCaps'] ) && is_bool( $tokens['labelsCaps'] ) ) {
			$out['tokens']['labelsCaps'] = $tokens['labelsCaps'];
		}

		// SPEC 8.2.
		foreach ( array( 'category', 'meta' ) as $part ) {
			if ( isset( $design['zones'][ $part ] ) && in_array( $design['zones'][ $part ], array( 'content', 'media' ), true ) ) {
				$out['zones'][ $part ] = $design['zones'][ $part ];
			}
		}
		$badges = isset( $design['badges'] ) && is_array( $design['badges'] ) ? $design['badges'] : array();
		foreach ( array( 'sale', 'featured', 'new' ) as $flag ) {
			if ( isset( $badges[ $flag ] ) && is_bool( $badges[ $flag ] ) ) {
				$out['badges'][ $flag ] = $badges[ $flag ];
			}
		}
		if ( isset( $badges['newDays'] ) && is_numeric( $badges['newDays'] ) ) {
			$out['badges']['newDays'] = max( 1, min( 90, (int) $badges['newDays'] ) );
		}
		foreach ( array( 'saleText', 'featuredText', 'newText' ) as $key ) {
			if ( isset( $badges[ $key ] ) && is_string( $badges[ $key ] ) ) {
				$out['badges'][ $key ] = mb_substr( sanitize_text_field( $badges[ $key ] ), 0, 40 );
			}
		}
		$button = isset( $design['button'] ) && is_array( $design['button'] ) ? $design['button'] : array();
		if ( isset( $button['show'] ) && is_bool( $button['show'] ) ) {
			$out['button']['show'] = $button['show'];
		}
		if ( isset( $button['label'] ) && is_string( $button['label'] ) ) {
			$out['button']['label'] = mb_substr( sanitize_text_field( $button['label'] ), 0, 40 );
		}
		if ( isset( $button['action'] ) && in_array( $button['action'], array( 'link', 'cart' ), true ) ) {
			$out['button']['action'] = $button['action'];
		}
		// SPEC 8.5.
		$tint = isset( $design['termColors'] ) && is_array( $design['termColors'] ) ? $design['termColors'] : array();
		foreach ( array( 'labels', 'accent' ) as $key ) {
			if ( isset( $tint[ $key ] ) && is_bool( $tint[ $key ] ) ) {
				$out['termColors'][ $key ] = $tint[ $key ];
			}
		}
		if ( isset( $design['backdrop'] ) && is_bool( $design['backdrop'] ) ) {
			$out['backdrop'] = $design['backdrop'];
		}
		$album = isset( $design['album'] ) && is_array( $design['album'] ) ? $design['album'] : array();
		$pick  = array(
			'look'  => array( 'stack', 'folder', 'plain' ),
			'text'  => array( 'over', 'below' ),
			'align' => array( 'start', 'center' ),
		);
		foreach ( $pick as $key => $allowed ) {
			if ( isset( $album[ $key ] ) && in_array( $album[ $key ], $allowed, true ) ) {
				$out['album'][ $key ] = $album[ $key ];
			}
		}
		foreach ( array( 'counts', 'description' ) as $key ) {
			if ( isset( $album[ $key ] ) && is_bool( $album[ $key ] ) ) {
				$out['album'][ $key ] = $album[ $key ];
			}
		}
		if ( isset( $album['nameSize'] ) && is_numeric( $album['nameSize'] ) && (int) $album['nameSize'] > 0 ) {
			$out['album']['nameSize'] = max( 12, min( 40, (int) $album['nameSize'] ) );
		}
		if ( isset( $album['color'] ) && is_string( $album['color'] ) ) {
			$out['album']['color'] = (string) sanitize_hex_color( $album['color'] );
		}
		return $out;
	}

	private static function sanitize_source( array $source ): array {
		$type = isset( $source['type'] ) && in_array( $source['type'], array( 'media', 'posts', 'woocommerce', 'folder' ), true ) ? $source['type'] : 'media';
		$out  = array( 'type' => $type );

		// SPEC 4.3: a folder under wp-content/uploads. The path is cleaned here and checked again on disk.
		if ( 'folder' === $type ) {
			$out['path']  = self::folder_path( $source['path'] ?? '' );
			$out['mode']  = in_array( $source['mode'] ?? '', array( 'albums', 'all' ), true ) ? $source['mode'] : 'albums';
			$out['order'] = in_array( $source['order'] ?? '', array( 'name', 'name-desc', 'newest', 'oldest' ), true ) ? $source['order'] : 'name';
			$out['limit'] = max( 1, min( self::LIMIT_MAX, (int) ( $source['limit'] ?? self::LIMIT_MAX ) ) );
			return $out;
		}

		if ( 'media' === $type ) {
			$out['ids']       = self::int_list( $source['ids'] ?? array() );
			$out['overrides'] = array();
			if ( isset( $source['overrides'] ) && is_array( $source['overrides'] ) ) {
				foreach ( $source['overrides'] as $id => $o ) {
					if ( ! is_array( $o ) || ! in_array( (int) $id, $out['ids'], true ) ) {
						continue;
					}
					$clean = ItemOverrides::sanitize( $o );
					if ( $clean ) {
						$out['overrides'][ (int) $id ] = $clean;
					}
				}
			}
			return $out;
		}

		// posts and woocommerce.
		$out['postType'] = 'woocommerce' === $type ? 'product' : sanitize_key( (string) ( $source['postType'] ?? 'post' ) );
		$out['taxonomy'] = sanitize_key( (string) ( $source['taxonomy'] ?? ( 'woocommerce' === $type ? 'product_cat' : 'category' ) ) );
		$out['terms']    = self::int_list( $source['terms'] ?? array() );
		$out['exclude']  = self::int_list( $source['exclude'] ?? array() ); // phpcs:ignore WordPressVIPMinimum.Performance.WPQueryParams.PostNotIn_exclude -- a config key, not a query argument.
		$out['orderby']  = in_array( $source['orderby'] ?? '', self::ORDERBY, true ) ? $source['orderby'] : 'date';
		$out['order']    = 'ASC' === strtoupper( (string) ( $source['order'] ?? '' ) ) ? 'ASC' : 'DESC';
		$out['limit']    = max( 1, min( self::LIMIT_MAX, (int) ( $source['limit'] ?? 50 ) ) );
		// Section 4.1: more query settings.
		$out['authors']  = self::int_list( $source['authors'] ?? array() );
		$out['include']  = array_slice( self::int_list( $source['include'] ?? array() ), 0, 200 );
		$out['fallback'] = absint( $source['fallback'] ?? 0 );
		$out['metaKey']  = self::meta_key( $source['metaKey'] ?? '' );
		$out['metaType'] = in_array( $source['metaType'] ?? '', array( 'text', 'number', 'date' ), true ) ? $source['metaType'] : 'text';
		if ( 'meta' === $out['orderby'] && '' === $out['metaKey'] ) {
			$out['orderby'] = 'date';
		}
		if ( 'include' === $out['orderby'] && ! $out['include'] ) {
			$out['orderby'] = 'date';
		}
		$out['metaRelation'] = 'OR' === ( $source['metaRelation'] ?? '' ) ? 'OR' : 'AND';
		$out['meta']         = array();
		foreach ( array_slice( is_array( $source['meta'] ?? null ) ? $source['meta'] : array(), 0, 5 ) as $rule ) {
			$key = is_array( $rule ) ? self::meta_key( $rule['key'] ?? '' ) : '';
			if ( '' === $key ) {
				continue;
			}
			$out['meta'][] = array(
				'key'     => $key,
				'compare' => in_array( $rule['compare'] ?? '', self::META_COMPARE, true ) ? $rule['compare'] : '=',
				'value'   => mb_substr( sanitize_text_field( (string) ( $rule['value'] ?? '' ) ), 0, 200 ),
				'type'    => in_array( $rule['type'] ?? '', array( 'text', 'number', 'date' ), true ) ? $rule['type'] : 'text',
			);
		}
		if ( 'woocommerce' === $type ) {
			foreach ( array( 'onSale', 'featured', 'inStock' ) as $flag ) {
				$out[ $flag ] = ! empty( $source[ $flag ] );
			}
		}
		return $out;
	}

	/** SPEC 4.3: a folder path relative to the uploads folder: no "..", no leading or trailing slash, safe characters. */
	public static function folder_path( mixed $path ): string {
		$path  = is_string( $path ) ? str_replace( '\\', '/', $path ) : '';
		$parts = array();
		foreach ( explode( '/', $path ) as $part ) {
			$part = trim( (string) preg_replace( '/[^\p{L}\p{N} _.,()&\'+-]/u', '', $part ) );
			if ( '' !== $part && '.' !== $part && '..' !== $part && ! str_starts_with( $part, '.' ) ) {
				$parts[] = $part;
			}
		}
		return mb_substr( implode( '/', $parts ), 0, 255 );
	}

	/** A custom field name: letters, digits, _ and - (ACF and most plugins), at most 64 characters. */
	private static function meta_key( mixed $key ): string {
		$key = is_string( $key ) ? trim( $key ) : '';
		return preg_match( '/^[A-Za-z0-9_\-]{1,64}$/', $key ) ? $key : '';
	}

	private static function sanitize_object( array $input, array $schema ): array {
		$out = array();
		foreach ( $schema as $key => $rule ) {
			if ( ! array_key_exists( $key, $input ) ) {
				continue;
			}
			$value = self::sanitize_value( $input[ $key ], $rule );
			if ( null !== $value ) {
				$out[ $key ] = $value;
			}
		}
		return $out;
	}

	private static function sanitize_value( mixed $value, mixed $rule ): mixed {
		if ( is_array( $rule ) && array_is_list( $rule ) ) {
			return in_array( $value, $rule, true ) ? $value : null;
		}
		if ( is_array( $rule ) ) {
			return is_array( $value ) ? self::sanitize_object( $value, $rule ) : null;
		}
		switch ( $rule ) {
			case 'bool':
				return is_bool( $value ) ? $value : null;
			case 'int':
				return is_numeric( $value ) ? max( 0, (int) $value ) : null;
			case 'peek':
				return is_numeric( $value ) ? round( max( 0, min( 0.5, (float) $value ) ), 2 ) : null;
			case 'columns':
				return 'auto' === $value ? 'auto' : ( is_numeric( $value ) ? max( 1, min( 12, (int) $value ) ) : null );
			case 'ratio':
				if ( is_numeric( $value ) && $value > 0 ) {
					return (float) $value;
				}
				return is_string( $value ) && preg_match( '/^\d+(\.\d+)?\/\d+(\.\d+)?$/', $value ) ? $value : null;
			case 'breakpoints':
				if ( ! is_array( $value ) ) {
					return null;
				}
				$list = array();
				foreach ( $value as $bp ) {
					if ( is_array( $bp ) && isset( $bp['maxWidth'] ) ) {
						$list[] = self::sanitize_object(
							$bp,
							array(
								'maxWidth'  => 'int',
								'columns'   => 'columns',
								'gap'       => 'int',
								'rowHeight' => 'int',
							)
						);
					}
				}
				return $list;
			case 'filters':
				if ( ! is_array( $value ) ) {
					return null;
				}
				$list = array();
				foreach ( $value as $f ) {
					if ( ! is_array( $f ) || empty( $f['group'] ) ) {
						continue;
					}
					// SPEC 8.9: a filter on another taxonomy names it; its group comes from the taxonomy.
					$tax    = isset( $f['taxonomy'] ) ? sanitize_key( (string) $f['taxonomy'] ) : '';
					$list[] = array_filter(
						array(
							'group'    => '' !== $tax ? self::tax_group( $tax ) : sanitize_key( (string) $f['group'] ),
							'taxonomy' => '' !== $tax ? $tax : null,
							'label'    => isset( $f['label'] ) ? sanitize_text_field( (string) $f['label'] ) : null,
							'ui'       => in_array( $f['ui'] ?? '', array( 'pills', 'tabs', 'select' ), true ) ? $f['ui'] : null,
							'multiple' => isset( $f['multiple'] ) ? (bool) $f['multiple'] : null,
							'all'      => isset( $f['all'] ) ? sanitize_text_field( (string) $f['all'] ) : null,
							'counts'   => isset( $f['counts'] ) ? (bool) $f['counts'] : null,
						),
						static fn( $v ) => null !== $v
					);
				}
				return $list;
			case 'search':
				if ( is_bool( $value ) ) {
					return $value;
				}
				if ( ! is_array( $value ) ) {
					return null;
				}
				return array_filter(
					array(
						'placeholder' => isset( $value['placeholder'] ) ? sanitize_text_field( (string) $value['placeholder'] ) : null,
						'fields'      => isset( $value['fields'] ) && is_array( $value['fields'] ) ? array_map( 'sanitize_key', $value['fields'] ) : null,
						'ui'          => isset( $value['ui'] ) ? (bool) $value['ui'] : null,
					),
					static fn( $v ) => null !== $v
				);
			case 'sort':
				if ( false === $value ) {
					return false;
				}
				if ( ! is_array( $value ) || empty( $value['options'] ) || ! is_array( $value['options'] ) ) {
					return null;
				}
				$options = array();
				foreach ( $value['options'] as $o ) {
					if ( is_array( $o ) && ! empty( $o['key'] ) ) {
						$options[] = array(
							'key'   => sanitize_key( (string) $o['key'] ),
							'label' => sanitize_text_field( (string) ( $o['label'] ?? $o['key'] ) ),
						);
					}
				}
				return array(
					'options' => $options,
					'default' => sanitize_key( (string) ( $value['default'] ?? 'index' ) ),
					'order'   => 'desc' === ( $value['order'] ?? '' ) ? 'desc' : 'asc',
				);
			case 'showTerms':
				if ( false === $value || 'first' === $value || 'all' === $value ) {
					return $value;
				}
				return is_string( $value ) && '' !== $value ? sanitize_key( $value ) : null;
			case 'i18n':
				if ( ! is_array( $value ) ) {
					return null;
				}
				$out = array();
				foreach ( $value as $k => $v ) {
					if ( is_string( $k ) && is_string( $v ) ) {
						$out[ preg_replace( '/[^A-Za-z]/', '', $k ) ] = sanitize_text_field( $v );
					}
				}
				return $out;
		}
		return null;
	}

	private static function int_list( mixed $value ): array {
		if ( ! is_array( $value ) ) {
			return array();
		}
		return array_values( array_unique( array_filter( array_map( 'absint', $value ) ) ) );
	}
}
