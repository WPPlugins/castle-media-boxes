<?php
/**
 * REST API for the admin panel: mediaboxes/v1 (SPEC section 7). Every route needs Plugin::capability();
 * the REST nonce is checked by WordPress itself for cookie-authenticated requests.
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes;

defined( 'ABSPATH' ) || exit;

final class Rest {

	public const NS = 'mediaboxes/v1';

	public static function register_hooks(): void {
		add_action( 'rest_api_init', array( self::class, 'routes' ) );
	}

	public static function can(): bool {
		return current_user_can( Plugin::capability() );
	}

	public static function routes(): void {
		$id_arg = array(
			'id' => array(
				'type'              => 'integer',
				'required'          => true,
				'sanitize_callback' => 'absint',
			),
		);
		$write  = array(
			'title'  => array(
				'type'              => 'string',
				'sanitize_callback' => 'sanitize_text_field',
			),
			'config' => array( 'type' => 'object' ),
		);

		register_rest_route(
			self::NS,
			'/grids',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( self::class, 'list_grids' ),
					'permission_callback' => array( self::class, 'can' ),
				),
				array(
					'methods'             => 'POST',
					'callback'            => array( self::class, 'create_grid' ),
					'permission_callback' => array( self::class, 'can' ),
					'args'                => $write,
				),
			)
		);
		register_rest_route(
			self::NS,
			'/grids/(?P<id>\d+)',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( self::class, 'get_grid' ),
					'permission_callback' => array( self::class, 'can' ),
					'args'                => $id_arg,
				),
				array(
					'methods'             => 'PUT',
					'callback'            => array( self::class, 'update_grid' ),
					'permission_callback' => array( self::class, 'can' ),
					'args'                => $id_arg + $write,
				),
				array(
					'methods'             => 'DELETE',
					'callback'            => array( self::class, 'delete_grid' ),
					'permission_callback' => array( self::class, 'can' ),
					'args'                => $id_arg,
				),
			)
		);
		register_rest_route(
			self::NS,
			'/grids/(?P<id>\d+)/duplicate',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'duplicate_grid' ),
				'permission_callback' => array( self::class, 'can' ),
				'args'                => $id_arg,
			)
		);
		// SPEC 13: grids of version 3.
		register_rest_route(
			self::NS,
			'/v3',
			array(
				'methods'             => 'GET',
				'callback'            => static fn() => rest_ensure_response( V3Import::summary() ),
				'permission_callback' => array( self::class, 'can' ),
			)
		);
		// SPEC 14: the example grids.
		register_rest_route(
			self::NS,
			'/examples',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => static fn() => rest_ensure_response( Examples::status() ),
					'permission_callback' => array( self::class, 'can' ),
				),
				array(
					'methods'             => 'POST',
					'callback'            => static fn( \WP_REST_Request $req ) => rest_ensure_response( Examples::create( (string) $req['name'], (array) $req['config'], (array) $req['pictures'] ) ),
					'permission_callback' => array( self::class, 'can' ),
					'args'                => array(
						'name'     => array( 'type' => 'string', 'required' => true ),
						'config'   => array( 'type' => 'object', 'required' => true ),
						'pictures' => array( 'type' => 'array', 'items' => array( 'type' => 'string' ), 'required' => true ),
					),
				),
				array(
					'methods'             => 'DELETE',
					'callback'            => static fn() => rest_ensure_response( Examples::remove() ),
					'permission_callback' => array( self::class, 'can' ),
				),
			)
		);
		register_rest_route(
			self::NS,
			'/examples/preview',
			array(
				'methods'             => 'POST',
				'callback'            => static fn( \WP_REST_Request $req ) => rest_ensure_response( Examples::preview( (array) $req['config'], (array) $req['pictures'] ) ),
				'permission_callback' => array( self::class, 'can' ),
				'args'                => array(
					'config'   => array( 'type' => 'object' ),
					'pictures' => array( 'type' => 'array', 'items' => array( 'type' => 'string' ) ),
				),
			)
		);
		register_rest_route(
			self::NS,
			'/v3/import',
			array(
				'methods'             => 'POST',
				'callback'            => static fn( \WP_REST_Request $req ) => rest_ensure_response( V3Import::import( array_map( 'strval', (array) $req['ids'] ) ) ),
				'permission_callback' => array( self::class, 'can' ),
				'args'                => array(
					'ids' => array(
						'type'     => 'array',
						'items'    => array( 'type' => 'string' ),
						'required' => true,
					),
				),
			)
		);
		// SPEC 7.1: export and import.
		register_rest_route(
			self::NS,
			'/export',
			array(
				'methods'             => 'GET',
				'callback'            => static fn( \WP_REST_Request $req ) => rest_ensure_response( Transfer::export( wp_parse_id_list( $req['ids'] ?? array() ), (bool) $req['styles'] ) ),
				'permission_callback' => array( self::class, 'can' ),
				'args'                => array(
					'ids'    => array(
						'type'    => 'string',
						'default' => '',
					),
					'styles' => array(
						'type'    => 'boolean',
						'default' => false,
					),
				),
			)
		);
		register_rest_route(
			self::NS,
			'/import',
			array(
				'methods'             => 'POST',
				'callback'            => static fn( \WP_REST_Request $req ) => rest_ensure_response( Transfer::import( (array) $req['data'] ) ),
				'permission_callback' => static fn() => self::can() && current_user_can( 'upload_files' ),
				'args'                => array(
					'data' => array(
						'type'     => 'object',
						'required' => true,
					),
				),
			)
		);
		register_rest_route(
			self::NS,
			'/preview',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'preview' ),
				'permission_callback' => array( self::class, 'can' ),
				'args'                => array( 'config' => array( 'type' => 'object' ) ),
			)
		);
		// The next items of a published grid, for its Load more (SPEC 4.2). Visitors use it, so it needs no login, but
		// it needs the key that a page showing the grid carries.
		register_rest_route(
			self::NS,
			'/grids/(?P<id>\d+)/items',
			array(
				'methods'             => 'GET',
				'callback'            => array( self::class, 'grid_items' ),
				'permission_callback' => array( self::class, 'can_load_items' ),
				'args'                => $id_arg + array(
					'key'    => array(
						'type'              => 'string',
						'default'           => '',
						'sanitize_callback' => 'sanitize_key',
					),
					'offset' => array(
						'type'              => 'integer',
						'default'           => 0,
						'minimum'           => 0,
						'maximum'           => Grid::LIMIT_MAX,
					),
					'count'  => array(
						'type'              => 'integer',
						'default'           => 24,
						'minimum'           => 1,
						'maximum'           => 100,
					),
					'seed'   => array(
						'type'              => 'integer',
						'default'           => 0,
						'sanitize_callback' => 'absint',
					),
				),
			)
		);
		register_rest_route(
			self::NS,
			'/sources',
			array(
				'methods'             => 'GET',
				'callback'            => array( self::class, 'sources' ),
				'permission_callback' => array( self::class, 'can' ),
			)
		);
	}

	/**
	 * What a page that shows a grid needs to ask for its other items (SPEC 4.2). Without it, anyone could read the
	 * grids of private pages by trying ids. The same for every visitor and without an end date, so cached pages work.
	 */
	public static function items_key( int $grid_id ): string {
		return wp_hash( 'mbwp-items-' . $grid_id );
	}

	/** Visitors with the grid's key, and the people who manage grids. */
	public static function can_load_items( \WP_REST_Request $req ): bool {
		return hash_equals( self::items_key( (int) $req['id'] ), (string) $req['key'] ) || self::can();
	}

	private static function grid_response( Grid $grid ): array {
		$post = get_post( $grid->id );
		return array(
			'id'        => $grid->id,
			'title'     => $grid->title,
			'config'    => $grid->config,
			'modified'  => $post ? mysql2date( 'c', $post->post_modified_gmt, false ) : null,
			'shortcode' => '[' . Shortcode::TAG . ' id="' . $grid->id . '"]',
		);
	}

	private static function not_found(): \WP_Error {
		return new \WP_Error( 'mbwp_not_found', __( 'This grid does not exist.', 'castle-media-boxes' ), array( 'status' => 404 ) );
	}

	public static function list_grids(): \WP_REST_Response {
		$posts = get_posts(
			array(
				'post_type'      => GridPostType::POST_TYPE,
				'post_status'    => 'publish',
				'posts_per_page' => 500,
				'orderby'        => 'modified',
				'order'          => 'DESC',
			)
		);
		$out   = array();
		foreach ( $posts as $post ) {
			$grid = Grid::find( $post->ID );
			if ( $grid ) {
				// The list shows each grid's first picture and how many items it has (SPEC 8.7).
				$first = Renderer::page( $grid, $grid->config['source'], 0, 3 );
				$out[] = array_merge(
					self::grid_response( $grid ),
					array(
						'items'  => (int) $first['total'],
						'thumbs' => array_values( array_filter( array_map( static fn( $i ) => (string) ( $i['thumb']['src'] ?? '' ), $first['items'] ) ) ),
					)
				);
			}
		}
		return rest_ensure_response( $out );
	}

	public static function get_grid( \WP_REST_Request $req ): \WP_REST_Response|\WP_Error {
		$grid = Grid::find( (int) $req['id'] );
		return $grid ? rest_ensure_response( self::grid_response( $grid ) ) : self::not_found();
	}

	public static function create_grid( \WP_REST_Request $req ): \WP_REST_Response|\WP_Error {
		$title = (string) ( $req['title'] ?? '' );
		$id    = Grid::save( (array) ( $req['config'] ?? array() ), '' !== $title ? $title : __( 'Untitled grid', 'castle-media-boxes' ) );
		if ( is_wp_error( $id ) ) {
			return $id;
		}
		$res = rest_ensure_response( self::grid_response( Grid::find( $id ) ) );
		$res->set_status( 201 );
		return $res;
	}

	public static function update_grid( \WP_REST_Request $req ): \WP_REST_Response|\WP_Error {
		$grid = Grid::find( (int) $req['id'] );
		if ( ! $grid ) {
			return self::not_found();
		}
		$config = $req->has_param( 'config' ) ? (array) $req['config'] : $grid->config;
		$title  = $req->has_param( 'title' ) ? (string) $req['title'] : $grid->title;
		$id     = Grid::save( $config, $title, $grid->id );
		return is_wp_error( $id ) ? $id : rest_ensure_response( self::grid_response( Grid::find( $id ) ) );
	}

	public static function delete_grid( \WP_REST_Request $req ): \WP_REST_Response|\WP_Error {
		$grid = Grid::find( (int) $req['id'] );
		if ( ! $grid ) {
			return self::not_found();
		}
		// `force` deletes for good (the panel always trashes; tests and scripts clean up after themselves).
		if ( rest_sanitize_boolean( $req['force'] ?? false ) && current_user_can( 'delete_post', $grid->id ) ) {
			wp_delete_post( $grid->id, true );
		} else {
			wp_trash_post( $grid->id );
		}
		return rest_ensure_response( array( 'deleted' => true ) );
	}

	public static function duplicate_grid( \WP_REST_Request $req ): \WP_REST_Response|\WP_Error {
		$grid = Grid::find( (int) $req['id'] );
		if ( ! $grid ) {
			return self::not_found();
		}
		/* translators: %s: grid name */
		$id = Grid::save( $grid->config, sprintf( __( '%s (copy)', 'castle-media-boxes' ), $grid->title ) );
		return is_wp_error( $id ) ? $id : rest_ensure_response( self::grid_response( Grid::find( $id ) ) );
	}

	/** Markup for an unsaved config; the panel shows it in an iframe with the engine (at most PREVIEW_MAX items). */
	public static function preview( \WP_REST_Request $req ): \WP_REST_Response {
		$config = Grid::sanitize( (array) ( $req['config'] ?? array() ) );
		$grid = new Grid( 0, '', $config );
		return rest_ensure_response( array( 'html' => Renderer::markup( $grid, 'mbwp-preview', array(), self::PREVIEW_MAX ) ) );
	}

	public const PREVIEW_MAX = 60;

	/** Next items of a published grid: { html, next, done }. */
	public static function grid_items( \WP_REST_Request $req ): \WP_REST_Response|\WP_Error {
		$grid = Grid::find( (int) $req['id'] );
		if ( ! $grid || 'publish' !== get_post_status( $grid->id ) ) {
			return self::not_found();
		}
		$source = $grid->config['source'];
		if ( $req['seed'] ) {
			$source['seed'] = (int) $req['seed'];
		}
		$offset = min( Grid::LIMIT_MAX, (int) $req['offset'] );
		$count  = max( 1, min( 100, (int) $req['count'] ) );
		$page   = Renderer::page( $grid, $source, $offset, $count );
		$next   = $offset + $count;
		$res    = rest_ensure_response(
			array(
				'html' => Renderer::items_html( $grid, $page['items'] ),
				'next' => $next,
				'done' => $next >= $page['total'],
			)
		);
		$res->header( 'Cache-Control', 'public, max-age=300' );
		return $res;
	}

	/** What the source pickers offer: post types (with their taxonomies and terms) and media categories. */
	public static function sources(): \WP_REST_Response {
		$types = array();
		$names = array( 'post' ); // the post types a grid can show.
		foreach ( $names as $name ) {
			$type = get_post_type_object( $name );
			if ( ! $type ) {
				continue;
			}
			$taxes = array();
			foreach ( get_object_taxonomies( $type->name, 'objects' ) as $tax ) {
				if ( ( ! $tax->public && ! str_starts_with( $tax->name, 'pa_' ) ) || 'post_format' === $tax->name || 'product_visibility' === $tax->name ) {
					continue;
				}
				$terms   = get_terms(
					array(
						'taxonomy'   => $tax->name,
						'hide_empty' => false,
						'number'     => 300,
					)
				);
				$taxes[] = array(
					'name'  => $tax->name,
					'label' => $tax->labels->singular_name,
					'terms' => is_array( $terms ) ? array_map(
						static fn( $t ) => array(
							'id'    => $t->term_id,
							'name'  => html_entity_decode( $t->name, ENT_QUOTES ),
							'count' => (int) $t->count,
							'color' => (string) sanitize_hex_color( (string) get_term_meta( $t->term_id, TermColors::META, true ) ),
						),
						$terms
					) : array(),
				);
			}
			$types[] = array(
				'name'       => $type->name,
				'label'      => $type->labels->name,
				'taxonomies' => $taxes,
			);
		}
		return rest_ensure_response(
			array(
				'postTypes'   => $types,
				'imageSizes'  => array_values( array_merge( get_intermediate_image_sizes(), array( 'full' ) ) ),
				// People with published posts, for the authors setting (SPEC 4.1).
				'authors'     => array_map(
					static fn( $u ) => array(
						'id'   => (int) $u->ID,
						'name' => $u->display_name,
					),
					get_users(
						array(
							'has_published_posts' => true,
							'number'              => 300,
							'orderby'             => 'display_name',
							'fields'              => array( 'ID', 'display_name' ),
						)
					)
				),
			)
		);
	}

}
