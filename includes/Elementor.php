<?php
/**
 * Elementor: the "Media Boxes" widget (SPEC 6.1). Nothing here runs unless Elementor is active.
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes;

defined( 'ABSPATH' ) || exit;

final class Elementor {

	public static function register_hooks(): void {
		add_action( 'elementor/widgets/register', array( self::class, 'register_widget' ) );
		// The editor preview re-renders widgets with Ajax; the engine must already be on that page.
		add_action( 'elementor/preview/enqueue_scripts', array( Assets::class, 'enqueue' ) );
	}

	/** @param \Elementor\Widgets_Manager $manager */
	public static function register_widget( $manager ): void {
		if ( class_exists( '\Elementor\Widget_Base' ) ) {
			$manager->register( new ElementorWidget() );
		}
	}

	/** True inside the Elementor editor or its preview, where deep links would rewrite the editor's address. */
	public static function editing(): bool {
		if ( ! class_exists( '\Elementor\Plugin' ) ) {
			return false;
		}
		$el = \Elementor\Plugin::$instance;
		return ( isset( $el->editor ) && $el->editor->is_edit_mode() ) || ( isset( $el->preview ) && $el->preview->is_preview_mode() );
	}

	/** Published grids for the widget's picker: id => name, by name. */
	public static function grids(): array {
		$posts = get_posts(
			array(
				'post_type'      => GridPostType::POST_TYPE,
				'post_status'    => 'publish',
				'posts_per_page' => 300,
				'orderby'        => 'title',
				'order'          => 'ASC',
				'no_found_rows'  => true,
			)
		);
		$out = array();
		foreach ( $posts as $post ) {
			$out[ (string) $post->ID ] = '' !== $post->post_title ? $post->post_title : __( '(no name)', 'castle-media-boxes' );
		}
		return $out;
	}
}
