<?php
/**
 * Grid config -> <media-boxes> markup (engine SPEC section 3). Mirrors the engine's renderItem(), so the HTML is
 * the same whether an item comes from PHP or from JavaScript. Every value is escaped here.
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes;

use CastlePlugins\MediaBoxes\Sources;

defined( 'ABSPATH' ) || exit;

final class Renderer {

	/** How many times each grid id was printed on this page (for unique element ids). */
	private static array $printed = array();

	/** True once a grid was printed on this request (Assets reads it). */
	public static bool $used = false;

	public static function render( int $grid_id, array $overrides = array() ): string {
		$grid = Grid::find( $grid_id );
		if ( ! $grid ) {
			return current_user_can( Plugin::capability() )
				? '<p class="mbwp-notice">' . esc_html__( 'Media Boxes: this grid does not exist or is not published.', 'castle-media-boxes' ) . '</p>'
				: '';
		}
		self::$printed[ $grid_id ] = ( self::$printed[ $grid_id ] ?? 0 ) + 1;
		$element_id                = 'mbwp-' . $grid_id . ( self::$printed[ $grid_id ] > 1 ? '-' . self::$printed[ $grid_id ] : '' );

		return self::markup( $grid, $element_id, $overrides );
	}

	/** Markup for a grid object (also used by the panel preview, with a config that is not saved). */
	public static function markup( Grid $grid, string $element_id, array $overrides = array(), int $max = 0 ): string {
		self::$used = true;
		Assets::enqueue();

		$options = Grid::sanitize( array( 'options' => array_replace_recursive( $grid->config['options'], $overrides ) ) )['options'];
		$options = apply_filters( 'mbwp_grid_options', $options + array( 'i18n' => array() ), $grid );
		$options['i18n'] = array_merge( self::i18n(), $options['i18n'] ?? array() );
		// SPEC 8.9: the taxonomy of a filter is the plugin's business; the engine only needs the group.
		foreach ( $options['filters'] ?? array() as $i => $f ) {
			unset( $options['filters'][ $i ]['taxonomy'] );
		}

		// SPEC 4.2: a saved grid with Load more prints its first page; the engine asks for the rest
		// (mb:need-items) and assets/front.js gets it from the items route. Elsewhere (preview, editor, other load
		// modes) every item up to the source's limit is printed.
		$source = $grid->config['source'];
		if ( 'rand' === ( $source['orderby'] ?? '' ) ) {
			$source['seed'] = wp_rand( 1, 999999 ); // the same random order for every page of this view.
		}
		$mode  = $options['load']['mode'] ?? 'button';
		$pages = 'button' === $mode;
		$remote = $pages && $grid->id > 0 && ! ( defined( 'REST_REQUEST' ) && REST_REQUEST );
		$first  = $remote ? self::first_page_size( $options ) : ( $max ? $max : Grid::LIMIT_MAX );
		$page   = self::page( $grid, $source, 0, $first );
		$items  = $page['items'];
		$attrs  = '';
		if ( $remote && $page['total'] > $first ) {
			$options['load']['pending'] = $page['total'] - $first;
			$attrs                      = self::attrs(
				array(
					'data-mbwp-items' => array( add_query_arg( 'key', Rest::items_key( $grid->id ), rest_url( Rest::NS . '/grids/' . $grid->id . '/items' ) ), 'url' ),
					'data-mbwp-next'  => $first,
					'data-mbwp-count' => self::next_page_size( $options ),
					'data-mbwp-seed'  => $source['seed'] ?? null,
				)
			);
		}

		$fields = $grid->config['item']['fields'];
		if ( ! in_array( 'category', $fields, true ) ) {
			$options['showTerms'] = false;
		}

		$design = $grid->config['design'];
		[ $style, $item_style ] = self::design_style( $design['tokens'] );
		$json   = wp_json_encode( $options, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
		// Scoped rules. The id is ours (mbwp-<int>) and the values come from Grid::sanitize_design (hex colours,
		// numbers), so they are safe in a stylesheet. own_css() hands them to WordPress.
		$sel = '#' . esc_attr( $element_id );
		$css = '';
		if ( $item_style ) {
			// `color` is resolved on <media-boxes> and inherited, so the item must use the new value itself.
			$css .= $sel . ' .mb-item{' . $item_style . 'color:var(--mb-text)}';
		}
		if ( 'center' === $design['align'] ) {
			$css .= $sel . ' .mb-content{text-align:center}' . $sel . ' .mb-meta,' . $sel . ' .mb-cats{justify-content:center}';
		}
		// SPEC 8.5: the category filter buttons take their category's color. Slugs are letters, digits and dashes,
		// colors are sanitized hex.
		if ( ! empty( $design['termColors']['labels'] ) && ! empty( $source['taxonomy'] ) && 'media' !== $source['type'] ) {
			foreach ( TermColors::all( $source['taxonomy'] ) as $name => $hex ) {
				$slug = TermColors::slug( (string) $name );
				if ( '' !== $slug ) {
					$f    = $sel . ' .mb-filters[data-group="category"]';
					$css .= $f . ' .mb-filter[data-value="' . $slug . '"]{--mbwp-term:' . $hex . ';--mbwp-term-ink:' . self::contrast( $hex ) . '}' . $f . ' .mb-filter[data-value="' . $slug . '"]::before{content:""}' . $f . ':not([data-ui="tabs"]) .mb-filter[data-value="' . $slug . '"][aria-pressed="true"]{background:' . $hex . ';color:' . self::contrast( $hex ) . '}';
				}
			}
		}
		$advanced = $grid->config['advanced'] ?? Grid::defaults()['advanced'];
		$class = trim( 'mbwp-grid ' . $advanced['class'] );
		// SPEC 8.11: a dark grid (or one that follows the device) carries its own background; front.css paints it
		// once the engine has set the theme.
		if ( in_array( $options['theme'] ?? 'light', array( 'dark', 'auto' ), true ) ) {
			if ( ! empty( $design['backdrop'] ) ) {
				$class .= ' mbwp-backdrop';
			}
			// The engine sets data-theme when it starts; printed here too, a dark grid is dark from the first paint.
			$attrs .= self::attrs( array( 'data-theme' => $options['theme'] ) );
		}
		$attrs .= self::own_css( $element_id, $css );
		$html   = $page['before'] ?? ''; // markup a source prints above its grid, escaped there.
		$html .= '<media-boxes id="' . esc_attr( $element_id ) . '" class="' . esc_attr( $class ) . '"' . ( $style ? ' style="' . esc_attr( $style ) . '"' : '' ) . $attrs . '>';
		$html .= '<script type="application/json" data-mb-options>' . $json . '</script>';
		foreach ( $items as $item ) {
			$html .= self::item( $item, $fields, $design );
		}
		$html .= '</media-boxes>';
		return $html;
	}

	/**
	 * The grid's own rules (SPEC 5): card design and category colors, both from sanitized values.
	 * On a page WordPress prints them with the plugin's stylesheet (wp_add_inline_style), in the head or, for a grid printed after it, with the
	 * late styles of the footer. Markup that travels without a page (the panel preview, the block and Elementor
	 * editors, Ajax) carries them in data-mbwp-css, which assets/front.js or the panel turns into a style element.
	 * Returns the attribute to print, or ''.
	 */
	private static function own_css( string $element_id, string $css ): string {
		if ( '' === $css ) {
			return '';
		}
		$page = ! wp_doing_ajax() && ! ( defined( 'REST_REQUEST' ) && REST_REQUEST ) && ! is_admin() && ! is_feed()
			&& ! Elementor::editing() && ! did_action( 'wp_print_footer_scripts' );
		if ( ! $page ) {
			return self::attrs( array( 'data-mbwp-css' => $css ) );
		}
		$handle = $element_id . '-own'; // mbwp-12-own: one handle per grid on the page, after the plugin's stylesheet.
		wp_register_style( $handle, false, array( 'mbwp-front' ), MBWP_VERSION );
		wp_enqueue_style( $handle );
		wp_add_inline_style( $handle, $css );
		return '';
	}

	/**
	 * Card design tokens (SPEC 8.1) -> engine CSS custom properties. Input is already sanitized by Grid.
	 * Returns [ element css, item css ]: the card background and its automatic text colours apply to the items
	 * only, so the filter bar keeps the page's colours.
	 */
	public static function design_style( array $t ): array {
		$vars = array();
		$item = array();
		if ( isset( $t['accent'] ) ) {
			$vars['--mb-accent']          = $t['accent'];
			$vars['--mb-accent-contrast'] = self::contrast( $t['accent'] );
		}
		$map = array(
			'text'        => '--mb-text',
			'textMuted'   => '--mb-text-muted',
			'placeholder' => '--mb-placeholder',
		);
		foreach ( $map as $key => $var ) {
			if ( isset( $t[ $key ] ) ) {
				$vars[ $var ] = $t[ $key ];
			}
		}
		// A card background without text colours gets readable ones (dark text on light, light on dark).
		if ( isset( $t['surface'] ) ) {
			$item['--mb-surface'] = $t['surface'];
			$on                   = self::contrast( $t['surface'] );
			if ( ! isset( $t['text'] ) ) {
				$item['--mb-text'] = $on;
			}
			if ( ! isset( $t['textMuted'] ) ) {
				$item['--mb-text-muted'] = '#ffffff' === $on ? 'rgb(255 255 255 / 0.74)' : 'rgb(22 24 29 / 0.66)';
			}
		}
		if ( isset( $t['overlay'] ) || isset( $t['overlayOpacity'] ) ) {
			[ $r, $g, $b ] = self::rgb( $t['overlay'] ?? '#0c0e12' );
			$vars['--mb-overlay-bg'] = sprintf( 'rgb(%d %d %d / %s)', $r, $g, $b, round( ( $t['overlayOpacity'] ?? 56 ) / 100, 2 ) );
		}
		if ( isset( $t['radius'] ) ) {
			$vars['--mb-radius']    = $t['radius'] . 'px';
			$vars['--mb-radius-sm'] = (int) round( $t['radius'] / 2 ) . 'px';
		}
		if ( isset( $t['shadow'] ) ) {
			$shadows = array(
				'none'   => array( 'none', 'none' ),
				'soft'   => array( '0 1px 2px rgb(16 24 40 / 0.04), 0 2px 8px rgb(16 24 40 / 0.04)', '0 2px 4px rgb(16 24 40 / 0.05), 0 14px 32px rgb(16 24 40 / 0.12)' ),
				'strong' => array( '0 2px 6px rgb(16 24 40 / 0.08), 0 10px 28px rgb(16 24 40 / 0.14)', '0 4px 10px rgb(16 24 40 / 0.1), 0 24px 48px rgb(16 24 40 / 0.22)' ),
			);
			[ $vars['--mb-shadow'], $vars['--mb-shadow-hover'] ] = $shadows[ $t['shadow'] ];
		}
		if ( isset( $t['titleSize'] ) ) {
			$vars['--mb-title-size'] = $t['titleSize'] . 'px';
		}
		if ( isset( $t['titleWeight'] ) ) {
			$vars['--mb-title-weight'] = (string) $t['titleWeight'];
		}
		if ( isset( $t['contentPad'] ) ) {
			$vars['--mb-content-pad'] = $t['contentPad'] . 'px';
		}
		if ( ! empty( $t['labelsCaps'] ) ) {
			$vars['--mb-label-transform'] = 'uppercase';
			$vars['--mb-label-tracking']  = '0.08em';
		}
		$join = static function ( array $list ): string {
			$css = '';
			foreach ( $list as $name => $value ) {
				$css .= $name . ':' . $value . ';';
			}
			return $css;
		};
		return array( $join( $vars ), $join( $item ) );
	}

	private static function rgb( string $hex ): array {
		$hex = ltrim( $hex, '#' );
		if ( 3 === strlen( $hex ) ) {
			$hex = $hex[0] . $hex[0] . $hex[1] . $hex[1] . $hex[2] . $hex[2];
		}
		return array( hexdec( substr( $hex, 0, 2 ) ), hexdec( substr( $hex, 2, 2 ) ), hexdec( substr( $hex, 4, 2 ) ) );
	}

	/** Black or white, whichever reads better on the colour (WCAG relative luminance). */
	public static function contrast( string $hex ): string {
		$lin = array_map(
			static function ( $c ) {
				$c /= 255;
				return $c <= 0.03928 ? $c / 12.92 : ( ( $c + 0.055 ) / 1.055 ) ** 2.4;
			},
			self::rgb( $hex )
		);
		$l = 0.2126 * $lin[0] + 0.7152 * $lin[1] + 0.0722 * $lin[2];
		return ( $l + 0.05 ) / 0.05 > 1.05 / ( $l + 0.05 ) ? '#16181d' : '#ffffff';
	}

	/**
	 * Items of a grid from position $offset (SPEC 4.2), after the `mbwp_source_items` filter.
	 *
	 * @return array{items: array, total: int}
	 */
	public static function page( Grid $grid, array $source, int $offset, int $count ): array {
		$classes = array(
			'media' => Sources\MediaSource::class,
			'posts' => Sources\PostsSource::class,
		);
		// A grid made by another edition can have a source this copy does not know: it shows no items.
		$class = $classes[ $source['type'] ] ?? null;
		$page  = $class ? ( new $class() )->page( $source, $grid, $offset, $count ) : array(
			'items' => array(),
			'total' => 0,
		);
		$page['items'] = apply_filters( 'mbwp_source_items', $page['items'], $source, $grid );
		return $page;
	}

	/** Items printed with the page: the first view plus one step, at least 24, so the first clicks need no request. */
	public static function first_page_size( array $options ): int {
		return max( 24, (int) ( $options['load']['initial'] ?? 12 ) + (int) ( $options['load']['step'] ?? 8 ) );
	}

	/** Items per request after that: at least one step, at least 24. */
	public static function next_page_size( array $options ): int {
		return max( 24, (int) ( $options['load']['step'] ?? 8 ) );
	}

	/** The .mb-item markup of a list of items, with the grid's fields and card design. */
	public static function items_html( Grid $grid, array $items ): string {
		$html = '';
		foreach ( $items as $item ) {
			$html .= self::item( $item, $grid->config['item']['fields'], $grid->config['design'] );
		}
		return $html;
	}

	/**
	 * One .mb-item, same structure as the engine's renderItem(), plus the plugin's card design (SPEC 8.2):
	 * parts on the image (chips) and a button.
	 */
	public static function item( array $item, array $fields, ?array $design = null ): string {
		$design = $design ?? Grid::defaults()['design'];
		$show   = static fn( string $f ) => in_array( $f, $fields, true );
		$attrs  = array();
		if ( ! empty( $item['id'] ) ) {
			$attrs['data-id'] = $item['id'];
		}
		if ( ! empty( $item['date'] ) ) {
			$attrs['data-date'] = $item['date'];
		}
		foreach ( $item['terms'] ?? array() as $group => $labels ) {
			$labels = array_filter( array_map( 'trim', array_map( 'strval', $labels ) ), 'strlen' );
			if ( $labels && preg_match( '/^[a-z][\w-]*$/i', $group ) ) {
				$attrs[ 'data-' . strtolower( $group ) ] = implode( ', ', $labels );
			}
		}
		foreach ( $item['data'] ?? array() as $key => $value ) {
			if ( null !== $value && preg_match( '/^[a-z][\w-]*$/i', $key ) ) {
				$attrs[ 'data-' . $key ] = (string) $value;
			}
		}
		if ( ! empty( $item['span']['cols'] ) ) {
			$attrs['data-cols'] = $item['span']['cols'];
		}
		if ( ! empty( $item['span']['rows'] ) ) {
			$attrs['data-rows'] = $item['span']['rows'];
		}

		// ---- content parts
		$parts = array();
		$cats  = $show( 'category' ) ? ( $item['terms']['category'] ?? array() ) : array();
		$tint  = $design['termColors'] ?? array();
		$hues  = ( ! empty( $tint['labels'] ) || ! empty( $tint['accent'] ) ) ? ( $item['colors'] ?? array() ) : array();
		if ( $cats ) {
			$parts['category'] = array_map(
				static function ( $t ) use ( $hues, $tint ) {
					$hex = ! empty( $tint['labels'] ) ? sanitize_hex_color( (string) ( $hues[ $t ] ?? '' ) ) : '';
					return $hex
						? '<span class="mbwp-term" style="--mbwp-term:' . esc_attr( $hex ) . ';--mbwp-term-ink:' . esc_attr( self::contrast( $hex ) ) . '">' . esc_html( $t ) . '</span>'
						: '<span>' . esc_html( $t ) . '</span>';
				},
				$cats
			);
		}
		// The card's accent from its first colored category (SPEC 8.5).
		$accent = '';
		if ( ! empty( $tint['accent'] ) ) {
			foreach ( $item['terms']['category'] ?? array() as $t ) {
				$accent = sanitize_hex_color( (string) ( $hues[ $t ] ?? '' ) );
				if ( $accent ) {
					$attrs['style'] = '--mb-accent:' . $accent . ';--mb-accent-contrast:' . self::contrast( $accent );
					break;
				}
			}
		}
		if ( $show( 'title' ) && ! empty( $item['title'] ) ) {
			$href           = $item['link']['href'] ?? '';
			$tag            = self::title_tag();
			$parts['title'] = '<' . $tag . ' class="mb-title">' . ( $href ? '<a href="' . esc_url( $href ) . '">' . esc_html( $item['title'] ) . '</a>' : esc_html( $item['title'] ) ) . '</' . $tag . '>';
		}
		if ( $show( 'text' ) && ! empty( $item['text'] ) ) {
			$parts['text'] = '<p class="mb-text">' . esc_html( $item['text'] ) . '</p>';
		}
		$meta = array();
		if ( $show( 'date' ) && ! empty( $item['date'] ) ) {
			$meta[] = '<time class="mb-date" datetime="' . esc_attr( $item['date'] ) . '">' . esc_html( date_i18n( get_option( 'date_format' ), strtotime( $item['date'] ) ) ) . '</time>';
		}
		if ( $show( 'author' ) && ! empty( $item['author'] ) ) {
			$meta[] = '<span class="mb-author">' . esc_html( $item['author'] ) . '</span>';
		}
		if ( $meta ) {
			$parts['meta'] = $meta;
		}
		$button_href = $item['link']['href'] ?? ( $item['buttonHref'] ?? '' );
		if ( ! isset( $parts['button'] ) && ! empty( $design['button']['show'] ) && $button_href ) {
			$label           = '' !== $design['button']['label'] ? $design['button']['label'] : __( 'View', 'castle-media-boxes' );
			$parts['button'] = '<p class="mbwp-actions"><a class="mbwp-button" href="' . esc_url( $button_href ) . '">' . esc_html( $label ) . '</a></p>';
		}

		// Parts placed on the image become chips; the others are printed in the content, in the chosen order.
		$chips = '';
		if ( isset( $parts['category'] ) && 'media' === ( $design['zones']['category'] ?? '' ) ) {
			$chips .= '<span class="mbwp-chips mbwp-chips--start">' . implode( '', $parts['category'] ) . '</span>';
			unset( $parts['category'] );
		}
		if ( isset( $parts['meta'] ) && 'media' === ( $design['zones']['meta'] ?? '' ) ) {
			$chips .= '<span class="mbwp-chips mbwp-chips--end">' . implode( '', $parts['meta'] ) . '</span>';
			unset( $parts['meta'] );
		}
		if ( isset( $parts['category'] ) ) {
			$parts['category'] = '<p class="mb-cats">' . implode( '', $parts['category'] ) . '</p>';
		}
		if ( isset( $parts['meta'] ) ) {
			$parts['meta'] = '<p class="mb-meta">' . implode( '', $parts['meta'] ) . '</p>';
		}

		$html  = '<article class="mb-item"' . self::attrs( $attrs ) . '>';
		$thumb = $item['thumb'] ?? null;
		$media = $item['media'] ?? null;

		if ( $thumb || $media ) {
			$inner = '';
			if ( ! empty( $thumb['src'] ) ) {
				$inner .= '<img' . self::attrs(
					array(
						'src'      => array( $thumb['src'], 'url' ),
						'width'    => $thumb['width'] ?? null,
						'height'   => $thumb['height'] ?? null,
						'alt'      => $thumb['alt'] ?? ( $item['title'] ?? '' ),
						'srcset'   => $thumb['srcset'] ?? null,
						'sizes'    => $thumb['sizes'] ?? null,
						'loading'  => 'lazy',
						'decoding' => 'async',
					)
				) . '>';
			}
			$inner .= $chips;
			if ( ! empty( $media['src'] ) ) {
				$html .= '<a class="mb-media"' . self::attrs(
					array(
						'href'            => array( $media['src'], 'url' ),
						'data-mb-type'    => $media['type'] ?? null,
						'data-mb-width'   => $media['width'] ?? null,
						'data-mb-height'  => $media['height'] ?? null,
						'data-mb-caption' => $media['caption'] ?? null,
						'data-mb-poster'  => isset( $media['poster'] ) ? array( $media['poster'], 'url' ) : null,
						'data-mb-srcset'  => $media['srcset'] ?? null,
						'data-mb-sizes'   => $media['sizes'] ?? null,
					)
				) . '>' . $inner . '</a>';
			} else {
				$html .= '<div class="mb-media">' . $inner . '</div>';
			}
		}

		$content = '';
		foreach ( $design['order'] ?? Grid::PARTS as $part ) {
			$content .= $parts[ $part ] ?? '';
		}
		if ( $content ) {
			$html .= '<div class="mb-content">' . $content . '</div>';
		}
		return $html . '</article>';
	}

	/**
	 * The element of a card title: h3, or what the `mbwp_title_tag` filter says (h2–h6, p or div), for pages
	 * whose heading outline needs another level.
	 */
	private static function title_tag(): string {
		static $tag = null;
		if ( null === $tag ) {
			$asked = (string) apply_filters( 'mbwp_title_tag', 'h3' );
			$tag   = in_array( $asked, array( 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'div' ), true ) ? $asked : 'h3';
		}
		return $tag;
	}

	/** Attribute string. A value of [url, 'url'] is escaped as a URL; null / '' are left out. */
	private static function attrs( array $attrs ): string {
		$out = '';
		foreach ( $attrs as $name => $value ) {
			if ( is_array( $value ) ) {
				$value = esc_url( (string) $value[0] );
			} elseif ( null === $value || '' === $value ) {
				continue;
			} else {
				$value = esc_attr( (string) $value );
			}
			if ( '' !== $value || 'alt' === $name ) {
				$out .= ' ' . $name . '="' . $value . '"';
			}
		}
		return $out;
	}

	/** Engine labels in the site language. */
	public static function i18n(): array {
		return array(
			'all'            => __( 'All', 'castle-media-boxes' ),
			'loadMore'       => __( 'Load more', 'castle-media-boxes' ),
			'loading'        => __( 'Loading…', 'castle-media-boxes' ),
			'noResults'      => __( 'Nothing matches your filters.', 'castle-media-boxes' ),
			/* translators: {count} and {total} are replaced by numbers. Keep the braces. */
			'showing'        => __( 'Showing {count} of {total}', 'castle-media-boxes' ),
			'close'          => __( 'Close', 'castle-media-boxes' ),
			'next'           => __( 'Next', 'castle-media-boxes' ),
			'previous'       => __( 'Previous', 'castle-media-boxes' ),
			'zoomIn'         => __( 'Zoom in', 'castle-media-boxes' ),
			'zoomOut'        => __( 'Zoom out', 'castle-media-boxes' ),
			'play'           => __( 'Start slideshow', 'castle-media-boxes' ),
			'pause'          => __( 'Pause slideshow', 'castle-media-boxes' ),
			'fullscreen'     => __( 'Fullscreen', 'castle-media-boxes' ),
			'exitFullscreen' => __( 'Exit fullscreen', 'castle-media-boxes' ),
			'thumbnails'     => __( 'Thumbnails', 'castle-media-boxes' ),
			/* translators: {current} and {total} are replaced by numbers. Keep the braces. */
			'counter'        => __( '{current} / {total}', 'castle-media-boxes' ),
			/* translators: {title} is replaced by the item title. Keep the braces. */
			'open'           => __( 'Open {title}', 'castle-media-boxes' ),
			'error'          => __( 'This could not be loaded.', 'castle-media-boxes' ),
			'lightbox'       => __( 'Lightbox', 'castle-media-boxes' ),
		);
	}
}
