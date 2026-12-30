<?php
/**
 * Admin menu "Media Boxes" and the React panel (admin/src, built to admin/build).
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes\Admin;

use CastlePlugins\MediaBoxes\Assets;
use CastlePlugins\MediaBoxes\Plugin;
use CastlePlugins\MediaBoxes\Shortcode;

defined( 'ABSPATH' ) || exit;

final class Menu {

	public const SLUG = 'media-boxes';

	private static string $hook = '';

	public static function register_hooks(): void {
		add_action( 'admin_menu', array( self::class, 'menu' ) );
		add_action( 'admin_enqueue_scripts', array( self::class, 'enqueue' ) );
		add_filter( 'plugin_action_links_' . plugin_basename( MBWP_FILE ), array( self::class, 'action_links' ) );
	}

	public static function menu(): void {
		$label = __( 'Media Boxes', 'castle-media-boxes' );
		// With version 3 active both menus would read "Media Boxes": name the version here.
		if ( defined( 'MEDIA_BOXES_PREFIX' ) ) {
			$label = __( 'Media Boxes 4.0', 'castle-media-boxes' );
		}
		self::$hook = (string) add_menu_page(
			$label,
			$label,
			Plugin::capability(),
			self::SLUG,
			array( self::class, 'page' ),
			'dashicons-grid-view',
			26
		);
	}

	public static function action_links( array $links ): array {
		array_unshift( $links, '<a href="' . esc_url( admin_url( 'admin.php?page=' . self::SLUG ) ) . '">' . esc_html__( 'Grids', 'castle-media-boxes' ) . '</a>' );
		return $links;
	}

	public static function page(): void {
		echo '<div class="wrap"><div id="mbwp-app"><p>' . esc_html__( 'Loading…', 'castle-media-boxes' ) . '</p></div></div>';
	}

	public static function enqueue( string $hook ): void {
		if ( $hook !== self::$hook ) {
			return;
		}
		$asset_file = MBWP_DIR . 'build/admin.asset.php';
		if ( ! is_readable( $asset_file ) ) {
			return;
		}
		$asset = require $asset_file;
		wp_enqueue_media();
		wp_enqueue_script( 'mbwp-admin', MBWP_URL . 'build/admin.js', $asset['dependencies'], $asset['version'], true );
		wp_enqueue_style( 'mbwp-admin', MBWP_URL . 'build/style-admin.css', array( 'wp-components' ), $asset['version'] );
		wp_set_script_translations( 'mbwp-admin', 'castle-media-boxes', MBWP_DIR . 'languages' );
		$ver = Assets::engine_version();
		wp_add_inline_script(
			'mbwp-admin',
			'window.mbwpAdmin = ' . wp_json_encode(
				array(
					'shortcodeTag' => Shortcode::TAG,
					'engine'       => array(
						'css' => MBWP_URL . Assets::engine_file( 'css' ) . '?ver=' . rawurlencode( $ver ),
						'js'  => MBWP_URL . Assets::engine_file( 'js' ) . '?ver=' . rawurlencode( $ver ),
						'front' => MBWP_URL . 'assets/front.css?ver=' . rawurlencode( Assets::file_version( 'assets/front.css' ) ),
					),
					'pageUrl'      => admin_url( 'admin.php?page=' . self::SLUG ),
					'examplesUrl'  => MBWP_URL . 'assets/examples/',
					'version'      => MBWP_VERSION,
				),
				JSON_HEX_TAG | JSON_UNESCAPED_SLASHES
			) . ';',
			'before'
		);
	}
}
