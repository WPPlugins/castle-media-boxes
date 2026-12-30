<?php
/**
 * Plugin Name:       Castle Media Boxes
 * Plugin URI:        https://castleplugins.com/media-boxes-wordpress/
 * Description:       Responsive grids and galleries of images and posts, with filters, load more and a built-in lightbox. Build a grid in the panel and add it with a block, the Elementor widget or a shortcode.
 * Version:           4.0.0
 * Requires at least: 6.5
 * Requires PHP:      8.1
 * Author:            Castle Plugins
 * Author URI:        https://castleplugins.com/
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       castle-media-boxes
 *
 * @package CastlePlugins\MediaBoxes
 */

defined( 'ABSPATH' ) || exit;

// The free edition (from wordpress.org, with its own name and folder) and a paid edition (folder media-boxes) can be
// installed together. They share every grid and setting, so only one runs: the paid one (SPEC 10). No named
// functions here: both files may be read in the same request.
if ( 'castle-media-boxes' === basename( __DIR__ ) ) {
	// Read from the active plugins, so it does not matter which of the two files WordPress loads first.
	if ( in_array( 'media-boxes/media-boxes.php', (array) get_option( 'active_plugins', array() ), true )
		|| ( is_multisite() && isset( ( (array) get_site_option( 'active_sitewide_plugins', array() ) )['media-boxes/media-boxes.php'] ) ) ) {
		add_action(
			'admin_notices',
			static function (): void {
				$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
				if ( ! current_user_can( 'activate_plugins' ) || ! $screen || 'plugins' !== $screen->id ) {
					return;
				}
				echo '<div class="notice notice-info is-dismissible"><p>' . esc_html__( 'Media Boxes Pro is active, so the free plugin is not running. Both use the same grids, so you can delete the free one.', 'castle-media-boxes' ) . '</p></div>';
			}
		);
		return;
	}
}
if ( defined( 'MBWP_VERSION' ) ) {
	return; // Another copy of the plugin is already running.
}

define( 'MBWP_VERSION', '4.0.0' );
define( 'MBWP_FILE', __FILE__ );
define( 'MBWP_DIR', plugin_dir_path( __FILE__ ) );
define( 'MBWP_URL', plugin_dir_url( __FILE__ ) );

spl_autoload_register(
	static function ( string $class ): void {
		$prefix = 'CastlePlugins\\MediaBoxes\\';
		if ( ! str_starts_with( $class, $prefix ) ) {
			return;
		}
		$relative = str_replace( '\\', '/', substr( $class, strlen( $prefix ) ) );
		$bases   = array( 'includes/' );
		foreach ( $bases as $base ) {
			$file = MBWP_DIR . $base . $relative . '.php';
			if ( is_readable( $file ) ) {
				require $file;
				return;
			}
		}
	}
);

add_action( 'plugins_loaded', array( CastlePlugins\MediaBoxes\Plugin::class, 'boot' ) );
