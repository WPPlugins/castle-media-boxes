<?php
/**
 * WordPress Abilities (SPEC 7.2): what AI assistants and other clients of the Abilities API (WordPress 6.9+) can do
 * with Media Boxes. Every ability checks the plugin capability; nothing here runs on older WordPress.
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes;

defined( 'ABSPATH' ) || exit;

final class Abilities {

	public const CATEGORY = 'media-boxes';

	public static function register_hooks(): void {
		add_action( 'wp_abilities_api_categories_init', array( self::class, 'category' ) );
		add_action( 'wp_abilities_api_init', array( self::class, 'register' ) );
	}

	public static function category(): void {
		if ( ! function_exists( 'wp_register_ability_category' ) ) {
			return;
		}
		wp_register_ability_category(
			self::CATEGORY,
			array(
				'label'       => __( 'Media Boxes', 'castle-media-boxes' ),
				'description' => __( 'Grids of the content of the site, with filters and a lightbox.', 'castle-media-boxes' ),
			)
		);
	}

	public static function can(): bool {
		return current_user_can( Plugin::capability() );
	}

	public static function register(): void {
		if ( ! function_exists( 'wp_register_ability' ) ) {
			return;
		}
		$grid_out = array(
			'type'       => 'object',
			'properties' => array(
				'id'        => array( 'type' => 'integer' ),
				'title'     => array( 'type' => 'string' ),
				'source'    => array( 'type' => 'string' ),
				'shortcode' => array( 'type' => 'string' ),
				'edit_url'  => array( 'type' => 'string' ),
			),
		);

		wp_register_ability(
			'media-boxes/list-grids',
			array(
				'label'               => __( 'List grids', 'castle-media-boxes' ),
				'description'         => __( 'Lists the Media Boxes grids of the site: id, name, what they show, the shortcode that places each one on a page, and the address of its editor.', 'castle-media-boxes' ),
				'category'            => self::CATEGORY,
				'output_schema'       => array(
					'type'  => 'array',
					'items' => $grid_out,
				),
				'execute_callback'    => array( self::class, 'list_grids' ),
				'permission_callback' => array( self::class, 'can' ),
				'meta'                => self::meta( true ),
			)
		);

		wp_register_ability(
			'media-boxes/get-grid',
			array(
				'label'               => __( 'Get a grid', 'castle-media-boxes' ),
				'description'         => __( 'Returns one Media Boxes grid with its full settings (source, layout and engine options, item fields, card design).', 'castle-media-boxes' ),
				'category'            => self::CATEGORY,
				'input_schema'        => array(
					'type'                 => 'object',
					'properties'           => array( 'id' => array( 'type' => 'integer', 'minimum' => 1 ) ),
					'required'             => array( 'id' ),
					'additionalProperties' => false,
				),
				'execute_callback'    => array( self::class, 'get_grid' ),
				'permission_callback' => array( self::class, 'can' ),
				'meta'                => self::meta( true ),
			)
		);

		$sources = array( 'media', 'posts' );
		$layouts = array( 'grid', 'masonry' );
		$about   = __( 'Creates a Media Boxes grid and returns its id and shortcode, to put on a page with the shortcode or the Media Boxes block. Source "media": attachment ids in order. "posts": the newest blog posts, optionally only some category ids. Everything else can be changed later in the grid editor.', 'castle-media-boxes' );
		$more    = array();
		$terms   = 'Only posts in these category (term) ids, for source "posts".';
		wp_register_ability(
			'media-boxes/create-grid',
			array(
				'label'               => __( 'Create a grid', 'castle-media-boxes' ),
				'description'         => $about,
				'category'            => self::CATEGORY,
				'input_schema'        => array(
					'type'                 => 'object',
					'properties'           => $more + array(
						'title'    => array(
							'type'      => 'string',
							'minLength' => 1,
							'maxLength' => 200,
						),
						'source'   => array(
							'type' => 'string',
							'enum' => $sources,
						),
						'ids'      => array(
							'type'        => 'array',
							'items'       => array( 'type' => 'integer' ),
							'description' => 'Attachment ids, for source "media".',
						),
						'terms'    => array(
							'type'        => 'array',
							'items'       => array( 'type' => 'integer' ),
							'description' => $terms,
						),
						'limit'    => array(
							'type'    => 'integer',
							'minimum' => 1,
							'maximum' => Grid::LIMIT_MAX,
						),
						'layout'   => array(
							'type' => 'string',
							'enum' => $layouts,
						),
						'columns'  => array(
							'type'    => 'integer',
							'minimum' => 1,
							'maximum' => 8,
						),
						'filter'   => array(
							'type'        => 'boolean',
							'description' => 'Show category filter buttons above the grid.',
						),
					),
					'required'             => array( 'title', 'source' ),
					'additionalProperties' => false,
				),
				'output_schema'       => $grid_out,
				'execute_callback'    => array( self::class, 'create_grid' ),
				'permission_callback' => array( self::class, 'can' ),
				'meta'                => self::meta( false ),
			)
		);

	}

	private static function meta( bool $readonly ): array {
		return array(
			'annotations'  => array(
				'readonly'    => $readonly,
				'destructive' => false,
				'idempotent'  => $readonly,
			),
			'show_in_rest' => true,
		);
	}

	private static function summary( \WP_Post $post, array $config ): array {
		return array(
			'id'        => $post->ID,
			'title'     => $post->post_title,
			'source'    => (string) ( $config['source']['type'] ?? 'media' ),
			'shortcode' => '[' . Shortcode::TAG . ' id="' . $post->ID . '"]',
			'edit_url'  => admin_url( 'admin.php?page=' . Admin\Menu::SLUG . '&grid=' . $post->ID ),
		);
	}

	public static function list_grids(): array {
		$out = array();
		foreach ( get_posts(
			array(
				'post_type'      => GridPostType::POST_TYPE,
				'post_status'    => 'publish',
				'posts_per_page' => 200,
				'no_found_rows'  => true,
			)
		) as $post ) {
			$grid  = Grid::find( $post->ID );
			$out[] = self::summary( $post, $grid ? $grid->config : array() );
		}
		return $out;
	}

	public static function get_grid( $input = null ): array|\WP_Error {
		$grid = Grid::find( absint( $input['id'] ?? 0 ) );
		if ( ! $grid ) {
			return new \WP_Error( 'mbwp_no_grid', __( 'There is no published grid with this id.', 'castle-media-boxes' ) );
		}
		return self::summary( get_post( $grid->id ), $grid->config ) + array( 'config' => $grid->config );
	}

	public static function create_grid( $input = null ): array|\WP_Error {
		$input  = is_array( $input ) ? $input : array();
		$type   = (string) ( $input['source'] ?? 'media' );
		$source = array( 'type' => $type );
		switch ( $type ) {
			case 'media':
				$source['ids'] = array_values( array_filter( array_map( 'absint', (array) ( $input['ids'] ?? array() ) ), static fn( $id ) => 'attachment' === get_post_type( $id ) ) );
				break;
			default:
				$source['postType'] = 'post';
				$source['terms']    = (array) ( $input['terms'] ?? array() );
				$source['limit']    = (int) ( $input['limit'] ?? 24 );
		}
		$options = array(
			'layout'  => (string) ( $input['layout'] ?? 'masonry' ),
			'columns' => (int) ( $input['columns'] ?? 3 ),
		);
		if ( ! empty( $input['filter'] ) ) {
			$options['filters'] = array( array( 'group' => 'category' ) );
		}
		$id = Grid::save(
			array(
				'source'  => $source,
				'options' => $options,
			),
			(string) $input['title']
		);
		if ( is_wp_error( $id ) ) {
			return $id;
		}
		$grid = Grid::find( $id );
		return self::summary( get_post( $id ), $grid ? $grid->config : array() );
	}

}
