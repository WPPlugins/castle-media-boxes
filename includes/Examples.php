<?php
/**
 * Example grids (SPEC 14). The illustrations in assets/examples/ can be previewed in any grid config without
 * touching the site; creating an example copies only the pictures it uses to the media library (once: later
 * examples reuse them) and saves one grid. Everything added is listed in the option mbwp_examples, so "Remove
 * examples" never touches the site's own content. The examples themselves are defined in admin/src/exampleList.js.
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes;

defined( 'ABSPATH' ) || exit;

final class Examples {

	public const OPTION = 'mbwp_examples';

	/** The pictures: name (file in assets/examples/) => [ group, title, caption, alt text ]. */
	public static function art(): array {
		return array(
			'dawn-range'   => array( 'landscapes', __( 'Dawn range', 'castle-media-boxes' ), __( 'Four ridges catch the first light.', 'castle-media-boxes' ), __( 'Layered pink and purple mountains under a pale sun.', 'castle-media-boxes' ) ),
			'dunes'        => array( 'landscapes', __( 'Dunes', 'castle-media-boxes' ), __( 'Wind shapes the sand into soft crests.', 'castle-media-boxes' ), __( 'Orange sand dunes under a light blue sky.', 'castle-media-boxes' ) ),
			'coast'        => array( 'landscapes', __( 'Coast', 'castle-media-boxes' ), __( 'A cliff, a calm sea and one rock.', 'castle-media-boxes' ), __( 'A brown cliff over a dark blue sea.', 'castle-media-boxes' ) ),
			'lake-at-dusk' => array( 'landscapes', __( 'Lake at dusk', 'castle-media-boxes' ), __( 'The mountains again, upside down.', 'castle-media-boxes' ), __( 'Dark mountains and the setting sun reflected in a lake.', 'castle-media-boxes' ) ),
			'forest'       => array( 'landscapes', __( 'Pine forest', 'castle-media-boxes' ), __( 'Three rows of pines in the morning haze.', 'castle-media-boxes' ), __( 'Rows of green pine trees under a pale yellow sun.', 'castle-media-boxes' ) ),
			'canyon'       => array( 'landscapes', __( 'Canyon', 'castle-media-boxes' ), __( 'Red rock walls and a river far below.', 'castle-media-boxes' ), __( 'Layered red canyon walls with a blue river between them.', 'castle-media-boxes' ) ),
			'snow-peak'    => array( 'landscapes', __( 'Snow peak', 'castle-media-boxes' ), __( 'One summit above the ridge line.', 'castle-media-boxes' ), __( 'A gray mountain with a snowy top against a blue sky.', 'castle-media-boxes' ) ),
			'palm-beach'   => array( 'landscapes', __( 'Palm beach', 'castle-media-boxes' ), __( 'Sunset, sand and a single palm.', 'castle-media-boxes' ), __( 'A palm tree on a beach with an orange sun over the sea.', 'castle-media-boxes' ) ),
			'arcade'       => array( 'buildings', __( 'Arcade', 'castle-media-boxes' ), __( 'Terracotta arches and their long shadows.', 'castle-media-boxes' ), __( 'Four rust-colored arches on a sand wall.', 'castle-media-boxes' ) ),
			'stairs'       => array( 'buildings', __( 'Stairs', 'castle-media-boxes' ), __( 'White steps and a thin rail.', 'castle-media-boxes' ), __( 'White stairs rising to the right with a dark handrail.', 'castle-media-boxes' ) ),
			'tower'        => array( 'buildings', __( 'Tower', 'castle-media-boxes' ), __( 'Some windows are already lit.', 'castle-media-boxes' ), __( 'A tall white building with rows of blue and yellow windows.', 'castle-media-boxes' ) ),
			'green-dome'   => array( 'buildings', __( 'Green dome', 'castle-media-boxes' ), __( 'Copper turned green over the years.', 'castle-media-boxes' ), __( 'A building with columns and a green dome.', 'castle-media-boxes' ) ),
			'lighthouse'   => array( 'buildings', __( 'Lighthouse', 'castle-media-boxes' ), __( 'Red and white, on watch over the bay.', 'castle-media-boxes' ), __( 'A red and white striped lighthouse by the sea.', 'castle-media-boxes' ) ),
			'row-houses'   => array( 'buildings', __( 'Row houses', 'castle-media-boxes' ), __( 'Five houses, five colors, one street.', 'castle-media-boxes' ), __( 'A row of colorful narrow houses with pointed roofs.', 'castle-media-boxes' ) ),
			'bridge'       => array( 'buildings', __( 'Old bridge', 'castle-media-boxes' ), __( 'Three arches over a slow river.', 'castle-media-boxes' ), __( 'A brick bridge with three arches reflected in the water.', 'castle-media-boxes' ) ),
			'balcony'      => array( 'buildings', __( 'Balcony', 'castle-media-boxes' ), __( 'Green shutters and a few flower pots.', 'castle-media-boxes' ), __( 'A window with green shutters and a small balcony with flowers.', 'castle-media-boxes' ) ),
			'vases'        => array( 'objects', __( 'Three vases', 'castle-media-boxes' ), __( 'Clay, ink and ochre on one shelf.', 'castle-media-boxes' ), __( 'A rust, a dark blue and a yellow vase on a shelf.', 'castle-media-boxes' ) ),
			'plant'        => array( 'objects', __( 'Agave', 'castle-media-boxes' ), __( 'A spiky plant in a terracotta pot.', 'castle-media-boxes' ), __( 'A green agave in an orange pot.', 'castle-media-boxes' ) ),
			'chair'        => array( 'objects', __( 'Chair', 'castle-media-boxes' ), __( 'Teal seat, walnut legs.', 'castle-media-boxes' ), __( 'A wooden chair with a teal seat and back.', 'castle-media-boxes' ) ),
			'fruit-bowl'   => array( 'objects', __( 'Fruit bowl', 'castle-media-boxes' ), __( 'Oranges, a lemon and a green apple.', 'castle-media-boxes' ), __( 'A white bowl of colorful fruit on a dark table.', 'castle-media-boxes' ) ),
			'lamp'         => array( 'objects', __( 'Desk lamp', 'castle-media-boxes' ), __( 'A pool of light on a dark desk.', 'castle-media-boxes' ), __( 'A yellow desk lamp shining down in a dark room.', 'castle-media-boxes' ) ),
			'teacups'      => array( 'objects', __( 'Tea for two', 'castle-media-boxes' ), __( 'A blue teapot and two small cups.', 'castle-media-boxes' ), __( 'A blue teapot next to an orange and a yellow cup.', 'castle-media-boxes' ) ),
			'books'        => array( 'objects', __( 'Book stack', 'castle-media-boxes' ), __( 'Six books and a small plant on top.', 'castle-media-boxes' ), __( 'A stack of six colorful books with a potted plant on top.', 'castle-media-boxes' ) ),
			'clock'        => array( 'objects', __( 'Wall clock', 'castle-media-boxes' ), __( 'Ten past eleven, or so.', 'castle-media-boxes' ), __( 'A round wall clock with a red second hand.', 'castle-media-boxes' ) ),
		);
	}

	private static function groups(): array {
		return array(
			'landscapes' => __( 'Landscapes', 'castle-media-boxes' ),
			'buildings'  => __( 'Buildings', 'castle-media-boxes' ),
			'objects'    => __( 'Objects', 'castle-media-boxes' ),
		);
	}

	/** Known picture names from a request, in order, without repeats. */
	private static function names( array $pictures ): array {
		return array_values( array_unique( array_intersect( array_map( 'strval', $pictures ), array_keys( self::art() ) ) ) );
	}

	private static function data(): array {
		$data = get_option( self::OPTION );
		$data = is_array( $data ) ? $data : array();
		return array(
			'images' => array_map( 'intval', (array) ( $data['images'] ?? array() ) ),
			'terms'  => array_map( 'intval', (array) ( $data['terms'] ?? array() ) ),
			'grids'  => array_map( 'intval', (array) ( $data['grids'] ?? array() ) ),
			'page'   => (int) ( $data['page'] ?? 0 ), // only from builds before the gallery
		);
	}

	/** What is in the site now: the example grids and pictures that are still there. */
	public static function status(): array {
		$data  = self::data();
		$grids = array();
		foreach ( $data['grids'] as $id ) {
			$grid = Grid::find( $id );
			if ( $grid ) {
				$grids[] = array(
					'id'   => $grid->id,
					'name' => $grid->title,
				);
			}
		}
		$images = count( array_filter( $data['images'], static fn( $id ) => (bool) get_post( $id ) ) );
		return array(
			'added'  => $grids || $images,
			'grids'  => $grids,
			'images' => $images,
		);
	}

	/**
	 * A grid config rendered with the pictures straight from the plugin folder: what the gallery shows before
	 * anything is added to the site.
	 */
	public static function preview( array $config, array $pictures ): array {
		$names = self::names( $pictures );
		$art   = self::art();
		$group = self::groups();
		$clean = Grid::sanitize( $config );
		$link  = $clean['item']['link'];
		$items = array();
		foreach ( $names as $i => $name ) {
			[ $g, $title, $caption, $alt ] = $art[ $name ];
			$file                          = MBWP_DIR . 'assets/examples/' . $name . '.jpg';
			$size                          = is_readable( $file ) ? getimagesize( $file ) : false;
			if ( ! $size ) {
				continue;
			}
			$url  = MBWP_URL . 'assets/examples/' . $name . '.jpg';
			$item = array(
				'id'    => 'x' . $i,
				'title' => $title,
				'text'  => $caption,
				'date'  => gmdate( 'c' ),
				'terms' => array( 'category' => array( $group[ $g ] ) ),
				'thumb' => array(
					'src'    => $url,
					'width'  => (int) $size[0],
					'height' => (int) $size[1],
					'alt'    => $alt,
				),
			);
			if ( 'lightbox' === $link ) {
				$item['media'] = array(
					'type'    => 'image',
					'src'     => $url,
					'width'   => (int) $size[0],
					'height'  => (int) $size[1],
					'caption' => $caption,
				);
			}
			$items[] = $item;
		}
		$clean['source'] = array(
			'type' => 'media',
			'ids'  => array(),
		);
		$fill            = static fn() => $items;
		add_filter( 'mbwp_source_items', $fill );
		$html = Renderer::markup( new Grid( 0, '', $clean ), 'mbwp-preview', array(), Rest::PREVIEW_MAX );
		remove_filter( 'mbwp_source_items', $fill );
		return array( 'html' => $html );
	}

	/** Saves one example as a new grid, copying the pictures it needs. Returns { grid, status }. */
	public static function create( string $name, array $config, array $pictures ): array|\WP_Error {
		$names = self::names( $pictures );
		if ( ! $names ) {
			return new \WP_Error( 'mbwp_examples_pictures', __( 'This example has no pictures.', 'castle-media-boxes' ), array( 'status' => 400 ) );
		}
		$ids = self::pictures( $names );
		if ( is_wp_error( $ids ) ) {
			return $ids;
		}
		$config['source'] = array(
			'type'      => 'media',
			'ids'       => $ids,
			'overrides' => array(),
		);
		$id               = Grid::save( $config, '' !== trim( $name ) ? $name : __( 'Example', 'castle-media-boxes' ) );
		if ( is_wp_error( $id ) ) {
			return $id;
		}
		$data            = self::data();
		$data['grids'][] = $id;
		update_option( self::OPTION, $data, false );
		return array(
			'grid'   => $id,
			'status' => self::status(),
		);
	}

	/**
	 * Attachment ids for these pictures, in order. A picture already copied by an earlier example (and still in the
	 * library) is reused; the others are copied now, saving the list after each one so a failure can still be
	 * removed.
	 *
	 * @return int[]|\WP_Error
	 */
	private static function pictures( array $names ): array|\WP_Error {
		require_once ABSPATH . 'wp-admin/includes/image.php';
		$data  = self::data();
		$art   = self::art();
		$known = array();
		foreach ( $data['images'] as $id ) {
			$file = (string) get_post_meta( $id, '_mbwp_example', true );
			if ( '' !== $file && '1' !== $file && get_post( $id ) ) {
				$known[ $file ] = $id;
			}
		}

		$ids = array();
		foreach ( $names as $name ) {
			if ( isset( $known[ $name ] ) ) {
				$ids[] = $known[ $name ];
				continue;
			}
			[ $group, $title, $caption, $alt ] = $art[ $name ];
			$bits                              = wp_upload_bits( 'media-boxes-' . $name . '.jpg', null, (string) file_get_contents( MBWP_DIR . 'assets/examples/' . $name . '.jpg' ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- a file in this plugin.
			if ( ! empty( $bits['error'] ) ) {
				/* translators: %s: the reason WordPress gives, e.g. the uploads folder is not writable. */
				return new \WP_Error( 'mbwp_examples_upload', sprintf( __( 'The example pictures could not be copied to the uploads folder: %s', 'castle-media-boxes' ), $bits['error'] ), array( 'status' => 500 ) );
			}
			$id = wp_insert_attachment(
				array(
					'post_mime_type' => 'image/jpeg',
					'post_title'     => $title,
					'post_excerpt'   => $caption,
					'post_status'    => 'inherit',
				),
				$bits['file'],
				0,
				true
			);
			if ( is_wp_error( $id ) ) {
				return $id;
			}
			$data['images'][] = $id;
			update_option( self::OPTION, $data, false );
			wp_update_attachment_metadata( $id, wp_generate_attachment_metadata( $id, $bits['file'] ) );
			update_post_meta( $id, '_wp_attachment_image_alt', $alt );
			update_post_meta( $id, '_mbwp_example', $name );
			$term = self::term( $group, $data );
			if ( $term ) {
				wp_set_object_terms( $id, array( $term ), GridPostType::MEDIA_TAX );
			}
			$ids[] = $id;
		}
		return $ids;
	}

	/** The media category for a group: an existing one with that name, or a new one (remembered for removal). */
	private static function term( string $group, array &$data ): int {
		$name  = self::groups()[ $group ];
		$found = term_exists( $name, GridPostType::MEDIA_TAX );
		if ( $found ) {
			return (int) $found['term_id'];
		}
		$term = wp_insert_term( $name, GridPostType::MEDIA_TAX );
		if ( is_wp_error( $term ) ) {
			return 0;
		}
		$data['terms'][] = (int) $term['term_id'];
		update_option( self::OPTION, $data, false );
		return (int) $term['term_id'];
	}

	/** Removes what the examples added: grids and pictures for good, and the categories they made if now empty. */
	public static function remove(): array {
		$data = self::data();
		foreach ( $data['grids'] as $id ) {
			$post = get_post( $id );
			if ( $post && GridPostType::POST_TYPE === $post->post_type ) {
				wp_delete_post( $post->ID, true );
			}
		}
		foreach ( $data['images'] as $id ) {
			if ( get_post_meta( $id, '_mbwp_example', true ) ) {
				wp_delete_attachment( $id, true );
			}
		}
		foreach ( $data['terms'] as $term_id ) {
			$term = get_term( $term_id, GridPostType::MEDIA_TAX );
			if ( $term && ! is_wp_error( $term ) && 0 === (int) $term->count ) {
				wp_delete_term( $term->term_id, GridPostType::MEDIA_TAX );
			}
		}
		// Builds before the gallery also made a draft page that showed the grids.
		if ( $data['page'] && 'page' === get_post_type( $data['page'] ) ) {
			wp_trash_post( $data['page'] );
		}
		delete_option( self::OPTION );
		return self::status();
	}
}
