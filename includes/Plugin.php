<?php
/**
 * Wires the plugin together.
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes;

defined( 'ABSPATH' ) || exit;

final class Plugin {

	public static function boot(): void {
		GridPostType::register_hooks();
		Assets::register_hooks();
		Shortcode::register_hooks();
		Rest::register_hooks();
		Block::register_hooks();
		Elementor::register_hooks();
		Abilities::register_hooks(); // WordPress 6.9+ (SPEC 7.2)
		ItemOverrides::register_hooks();
		TermColors::register_hooks();
		V3Import::register_hooks();
		if ( is_admin() ) {
			Admin\Menu::register_hooks();
			Admin\ItemMetaBox::register_hooks();
		}
	}

	/** Capability needed to create, edit and delete grids. */
	public static function capability(): string {
		return (string) apply_filters( 'mbwp_capability', 'manage_options' );
	}
}
