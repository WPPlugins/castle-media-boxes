<?php
/**
 * The mbwp_grid post type: one post per grid, its configuration in the _mbwp_config meta (JSON).
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes;

defined( 'ABSPATH' ) || exit;

final class GridPostType {

	public const POST_TYPE = 'mbwp_grid';
	public const META      = '_mbwp_config';
	public const MEDIA_TAX = 'mbwp_media_category';

	public static function register_hooks(): void {
		add_action( 'init', array( self::class, 'register' ) );
	}

	public static function register(): void {
		$cap = Plugin::capability();

		register_post_type(
			self::POST_TYPE,
			array(
				'labels'          => array(
					'name'          => __( 'Grids', 'castle-media-boxes' ),
					'singular_name' => __( 'Grid', 'castle-media-boxes' ),
				),
				'public'          => false,
				'show_ui'         => false,
				'show_in_rest'    => false,
				'rewrite'         => false,
				'query_var'       => false,
				'supports'        => array( 'title', 'revisions' ),
				'capabilities'    => array(
					'edit_post'          => $cap,
					'read_post'          => $cap,
					'delete_post'        => $cap,
					'edit_posts'         => $cap,
					'edit_others_posts'  => $cap,
					'delete_posts'       => $cap,
					'publish_posts'      => $cap,
					'read_private_posts' => $cap,
					'create_posts'       => $cap,
				),
				'map_meta_cap'    => false,
			)
		);

		register_post_meta(
			self::POST_TYPE,
			self::META,
			array(
				'type'          => 'string',
				'single'        => true,
				'show_in_rest'  => false,
				'auth_callback' => static fn() => current_user_can( $cap ),
			)
		);

		// Categories for media library items, used as filter terms by the media source.
		register_taxonomy(
			self::MEDIA_TAX,
			'attachment',
			array(
				'labels'            => array(
					'name'          => __( 'Media categories', 'castle-media-boxes' ),
					'singular_name' => __( 'Media category', 'castle-media-boxes' ),
				),
				'public'            => false,
				'show_ui'           => true,
				'show_admin_column' => true,
				'show_in_rest'      => true,
				'hierarchical'      => true,
				'rewrite'           => false,
				'update_count_callback' => '_update_generic_term_count',
			)
		);
	}
}
