<?php
/**
 * [mediaboxes id="123"] — version 3 keeps its own [media_boxes] shortcode.
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes;

defined( 'ABSPATH' ) || exit;

final class Shortcode {

	public const TAG = 'mediaboxes';

	public static function register_hooks(): void {
		add_shortcode( self::TAG, array( self::class, 'render' ) );
	}

	public static function render( $atts ): string {
		$atts = shortcode_atts(
			array(
				'id'      => 0,
				'theme'   => '',
				'layout'  => '',
				'columns' => '',
			),
			(array) $atts,
			self::TAG
		);
		$overrides = array_filter(
			array(
				'theme'   => $atts['theme'],
				'layout'  => $atts['layout'],
				'columns' => '' === $atts['columns'] ? '' : ( 'auto' === $atts['columns'] ? 'auto' : (int) $atts['columns'] ),
			),
			static fn( $v ) => '' !== $v
		);
		return self::wrap( Renderer::render( absint( $atts['id'] ), $overrides ) );
	}

	/**
	 * A shortcode written next to text or to another shortcode ends up inside a <p>. The first <article> would then
	 * close that paragraph and the grid with it, leaving the grid empty. A <div> closes the paragraph first.
	 */
	public static function wrap( string $html ): string {
		return '' === $html ? '' : '<div class="mbwp-shortcode">' . $html . '</div>';
	}
}
