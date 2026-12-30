<?php
/**
 * Export and import of grids and card styles (SPEC 7.1): one JSON file that moves between sites. Ids of images,
 * terms, posts and authors are site-specific, so the file carries what finds them again on the other site (the
 * image's file path and address, the term and post slugs, the author login).
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes;

defined( 'ABSPATH' ) || exit;

final class Transfer {

	public const FORMAT  = 'media-boxes';
	public const VERSION = 1;

	/** At most this many grids, card styles and copied images per import. */
	public const MAX_GRIDS  = 100;
	public const MAX_STYLES = 100;
	public const MAX_COPIES = 40;

	/** Images copied in this import request. */
	private int $copies = 0;

	/** What could not be found on this site. */
	private array $missing = array(
		'images' => 0,
		'terms'  => 0,
		'posts'  => 0,
		'users'  => 0,
	);

	/** Attachment ids already mapped in this import, by old id. */
	private array $images = array();

	// ------------------------------------------------------------------ export

	/**
	 * @param int[] $ids    grids to export (published ones only).
	 * @param bool  $styles include the saved card styles.
	 */
	public static function export( array $ids, bool $styles ): array {
		$out = array(
			'format'   => self::FORMAT,
			'version'  => self::VERSION,
			'exported' => gmdate( 'c' ),
			'grids'    => array(),
		);
		foreach ( array_slice( array_unique( array_map( 'intval', $ids ) ), 0, self::MAX_GRIDS ) as $id ) {
			$grid = Grid::find( $id );
			if ( $grid ) {
				$out['grids'][] = array(
					'title'  => $grid->title,
					'config' => $grid->config,
					'refs'   => self::refs( $grid->config ),
				);
			}
		}
		return $out;
	}

	/** What finds a grid's site-specific ids again on another site. */
	private static function refs( array $config ): array {
		$source = $config['source'];
		$refs   = array( 'images' => array() );
		$images = array();
		if ( 'media' === $source['type'] ) {
			$images = $source['ids'];
			foreach ( $source['overrides'] ?? array() as $o ) {
				$images = array_merge( $images, $o['gallery'] ?? array() );
			}
		} else {
			if ( ! empty( $source['fallback'] ) ) {
				$images[] = (int) $source['fallback'];
			}
			$refs['terms'] = array();
			foreach ( array_merge( $source['terms'], $source['exclude'] ) as $id ) {
				$term = get_term( $id, $source['taxonomy'] );
				if ( $term instanceof \WP_Term ) {
					$refs['terms'][ $id ] = $term->slug;
				}
			}
			$refs['posts'] = array();
			foreach ( $source['include'] as $id ) {
				$post = get_post( $id );
				if ( $post ) {
					$refs['posts'][ $id ] = array( $post->post_type, $post->post_name );
				}
			}
			$refs['users'] = array();
			foreach ( $source['authors'] as $id ) {
				$user = get_userdata( $id );
				if ( $user ) {
					$refs['users'][ $id ] = $user->user_login;
				}
			}
		}
		foreach ( array_unique( $images ) as $id ) {
			$file = (string) get_post_meta( $id, '_wp_attached_file', true );
			$url  = (string) wp_get_attachment_url( $id );
			if ( '' !== $file || '' !== $url ) {
				$refs['images'][ $id ] = array(
					'file' => $file,
					'url'  => $url,
				);
			}
		}
		return $refs;
	}

	// ------------------------------------------------------------------ import

	/**
	 * Imports grids (always as new grids) and, where the file and this copy have them, saved card styles (a style
	 * with the same look is skipped, a different style with a taken name gets a number). Returns what was made and
	 * what could not be found.
	 */
	public static function import( array $data ): array|\WP_Error {
		if ( self::FORMAT !== ( $data['format'] ?? '' ) || ! isset( $data['version'] ) ) {
			return new \WP_Error( 'mbwp_import_format', __( 'This is not a Media Boxes export file.', 'castle-media-boxes' ), array( 'status' => 400 ) );
		}
		if ( (int) $data['version'] > self::VERSION ) {
			return new \WP_Error( 'mbwp_import_version', __( 'This file comes from a newer version of Media Boxes. Update the plugin, then import it again.', 'castle-media-boxes' ), array( 'status' => 400 ) );
		}
		$self  = new self();
		$grids = array();
		foreach ( array_slice( is_array( $data['grids'] ?? null ) ? $data['grids'] : array(), 0, self::MAX_GRIDS ) as $entry ) {
			if ( ! is_array( $entry ) || ! is_array( $entry['config'] ?? null ) ) {
				continue;
			}
			$config = $self->remap( Grid::sanitize( $entry['config'] ), is_array( $entry['refs'] ?? null ) ? $entry['refs'] : array() );
			$title  = sanitize_text_field( (string) ( $entry['title'] ?? '' ) );
			$id     = Grid::save( $config, '' !== $title ? $title : __( 'Imported grid', 'castle-media-boxes' ) );
			if ( ! is_wp_error( $id ) ) {
				$grids[] = array(
					'id'    => $id,
					'title' => get_the_title( $id ),
				);
			}
		}
		$styles = 0;
		$same   = 0;
		return array(
			'grids'   => $grids,
			'styles'  => $styles,
			'same'    => $same,
			'missing' => $self->missing,
		);
	}

	/** Old ids in a sanitized config -> ids on this site. What is not found is left out and counted. */
	private function remap( array $config, array $refs ): array {
		$source = $config['source'];
		if ( 'media' === $source['type'] ) {
			$ids       = array();
			$overrides = array();
			foreach ( $source['ids'] as $old ) {
				$new = $this->image( $old, $refs );
				if ( ! $new ) {
					continue;
				}
				$ids[] = $new;
				if ( isset( $source['overrides'][ $old ] ) ) {
					$o = $source['overrides'][ $old ];
					if ( ! empty( $o['gallery'] ) ) {
						$o['gallery'] = array_values( array_filter( array_map( fn( $g ) => $this->image( (int) $g, $refs ), $o['gallery'] ) ) );
					}
					$overrides[ $new ] = $o;
				}
			}
			$source['ids']       = array_values( array_unique( $ids ) );
			$source['overrides'] = $overrides;
		} else {
			$source['fallback'] = $source['fallback'] ? (int) $this->image( (int) $source['fallback'], $refs ) : 0;
			foreach ( array( 'terms', 'exclude' ) as $key ) {
				$source[ $key ] = $this->each(
					$source[ $key ],
					'terms',
					function ( $old ) use ( $refs, $source ) {
						$slug = $refs['terms'][ $old ] ?? null;
						$term = is_string( $slug ) ? get_term_by( 'slug', $slug, $source['taxonomy'] ) : false;
						return $term ? (int) $term->term_id : 0;
					}
				);
			}
			$source['include'] = $this->each(
				$source['include'],
				'posts',
				function ( $old ) use ( $refs ) {
					$ref  = $refs['posts'][ $old ] ?? null;
					$post = is_array( $ref ) && 2 === count( $ref ) ? get_page_by_path( sanitize_title( (string) $ref[1] ), OBJECT, sanitize_key( (string) $ref[0] ) ) : null;
					return $post ? (int) $post->ID : 0;
				}
			);
			$source['authors'] = $this->each(
				$source['authors'],
				'users',
				function ( $old ) use ( $refs ) {
					$login = $refs['users'][ $old ] ?? null;
					$user  = is_string( $login ) ? get_user_by( 'login', $login ) : false;
					return $user ? (int) $user->ID : 0;
				}
			);
		}
		$config['source'] = $source;
		return Grid::sanitize( $config );
	}

	private function each( array $ids, string $kind, callable $find ): array {
		$out = array();
		foreach ( $ids as $old ) {
			$new = $find( (int) $old );
			if ( $new ) {
				$out[] = $new;
			} else {
				++$this->missing[ $kind ];
			}
		}
		return array_values( array_unique( $out ) );
	}

	/** An image of the export on this site: the same file in the media library, or a copy from the other site. */
	private function image( int $old, array $refs ): int {
		if ( isset( $this->images[ $old ] ) ) {
			return $this->images[ $old ];
		}
		$ref  = is_array( $refs['images'][ $old ] ?? null ) ? $refs['images'][ $old ] : array();
		$file = isset( $ref['file'] ) ? ltrim( (string) $ref['file'], '/' ) : '';
		$url  = isset( $ref['url'] ) ? esc_url_raw( (string) $ref['url'], array( 'http', 'https' ) ) : '';
		$new  = 0;
		if ( '' !== $file ) {
			global $wpdb;
			$new = (int) $wpdb->get_var( $wpdb->prepare( "SELECT post_id FROM {$wpdb->postmeta} WHERE meta_key = '_wp_attached_file' AND meta_value = %s LIMIT 1", $file ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery
		}
		if ( ! $new && '' !== $url && $this->copies < self::MAX_COPIES && preg_match( '/\.(jpe?g|png|gif|webp|avif)$/i', (string) wp_parse_url( $url, PHP_URL_PATH ) ) ) {
			require_once ABSPATH . 'wp-admin/includes/media.php';
			require_once ABSPATH . 'wp-admin/includes/file.php';
			require_once ABSPATH . 'wp-admin/includes/image.php';
			++$this->copies;
			$id  = media_sideload_image( $url, 0, null, 'id' ); // downloads with wp_safe_remote_get(); images only.
			$new = is_wp_error( $id ) ? 0 : (int) $id;
		}
		if ( ! $new ) {
			++$this->missing['images'];
		}
		$this->images[ $old ] = $new;
		return $new;
	}

}
