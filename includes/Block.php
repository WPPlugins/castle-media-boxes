<?php
/**
 * Block castleplugins/media-boxes: picks a grid and renders it on the server with Renderer (SPEC section 6).
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes;

defined( 'ABSPATH' ) || exit;

final class Block {

	public static function register_hooks(): void {
		// After Assets::register (init, priority 10), because block.json names the engine handles.
		add_action( 'init', array( self::class, 'register' ), 20 );
	}

	public static function register(): void {
		if ( ! is_readable( MBWP_DIR . 'build/block.asset.php' ) ) {
			return; // Not built yet (development checkout).
		}
		if ( ! function_exists( 'register_block_type' ) ) {
			return;
		}
		register_block_type(
			MBWP_DIR . 'blocks/grid',
			array( 'render_callback' => array( self::class, 'render' ) )
		);
		$handle = 'castleplugins-media-boxes-editor-script';
		wp_set_script_translations( $handle, 'castle-media-boxes', MBWP_DIR . 'languages' );
		wp_add_inline_script(
			$handle,
			'window.mbwpBlock = ' . wp_json_encode( array( 'adminUrl' => admin_url( 'admin.php?page=' . Admin\Menu::SLUG ) ), JSON_UNESCAPED_SLASHES ) . ';',
			'before'
		);
	}

	public static function render( array $attributes ): string {
		$id = absint( $attributes['gridId'] ?? 0 );
		if ( ! $id ) {
			return '';
		}
		$overrides = array();
		$theme     = (string) ( $attributes['theme'] ?? '' );
		if ( in_array( $theme, array( 'light', 'dark', 'auto' ), true ) ) {
			$overrides['theme'] = $theme;
		}
		// In the block editor preview, deep links would rewrite the editor's address.
		if ( defined( 'REST_REQUEST' ) && REST_REQUEST ) {
			$overrides['deepLink'] = array(
				'filter'   => false,
				'lightbox' => false,
			);
		}
		$html = Renderer::render( $id, $overrides );
		if ( '' === $html ) {
			return '';
		}
		return '<div ' . get_block_wrapper_attributes( array( 'class' => 'mbwp-block' ) ) . '>' . $html . '</div>';
	}
}
