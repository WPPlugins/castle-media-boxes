<?php
/**
 * Engine CSS and JS: registered on every page, enqueued only when a grid is printed.
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes;

defined( 'ABSPATH' ) || exit;

final class Assets {

	public const HANDLE = 'media-boxes';

	public static function register_hooks(): void {
		add_action( 'init', array( self::class, 'register' ) );
	}

	public static function engine_version(): string {
		$file = MBWP_DIR . 'engine/VERSION';
		$ver  = is_readable( $file ) ? trim( (string) file_get_contents( $file ) ) : MBWP_VERSION; // phpcs:ignore WordPress.WP.AlternativeFunctions
		// A synced engine with the same version number still gets a new URL, so browsers do not keep the old file.
		$js = MBWP_DIR . self::engine_file( 'js' );
		return is_readable( $js ) ? $ver . '.' . filemtime( $js ) : $ver;
	}

	/**
	 * The engine file to load, from the plugin folder: minified for visitors, the readable copy with SCRIPT_DEBUG
	 * (or when a checkout has no minified build).
	 */
	public static function engine_file( string $type ): string {
		$min = 'engine/media-boxes.min.' . $type;
		if ( ( defined( 'SCRIPT_DEBUG' ) && SCRIPT_DEBUG ) || ! is_readable( MBWP_DIR . $min ) ) {
			return 'engine/media-boxes.' . $type;
		}
		return $min;
	}

	/** The plugin's own front files: the plugin version plus the file's date, for the same reason. */
	public static function file_version( string $path ): string {
		$file = MBWP_DIR . $path;
		return is_readable( $file ) ? MBWP_VERSION . '.' . filemtime( $file ) : MBWP_VERSION;
	}

	public static function register(): void {
		$ver = self::engine_version();
		wp_register_style( self::HANDLE, MBWP_URL . self::engine_file( 'css' ), array(), $ver );
		wp_register_style( 'mbwp-front', MBWP_URL . 'assets/front.css', array( self::HANDLE ), self::file_version( 'assets/front.css' ) );
		// Answers the engine's mb:need-items with the next items from the server (SPEC 4.2). No dependencies.
		wp_register_script(
			'mbwp-front',
			MBWP_URL . 'assets/front.js',
			array(),
			self::file_version( 'assets/front.js' ),
			array(
				'in_footer' => true,
				'strategy'  => 'defer',
			)
		);
		wp_register_script(
			self::HANDLE,
			MBWP_URL . self::engine_file( 'js' ),
			array(),
			$ver,
			array(
				'in_footer' => true,
				'strategy'  => 'defer',
			)
		);
	}

	/** Called by Renderer. Styles enqueued after wp_head print in the footer, which is fine for a custom element. */
	public static function enqueue(): void {
		if ( ! wp_style_is( self::HANDLE, 'registered' ) ) {
			self::register();
		}
		wp_enqueue_style( 'mbwp-front' ); // depends on the engine stylesheet.
		wp_enqueue_script( self::HANDLE );
		wp_enqueue_script( 'mbwp-front' );
	}
}
