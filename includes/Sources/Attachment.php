<?php
/**
 * Helpers shared by sources: an attachment as engine thumb / media data.
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes\Sources;

defined( 'ABSPATH' ) || exit;

final class Attachment {

	/** The grid image: { src, width, height, srcset, sizes, alt } or null. */
	public static function thumb( int $id, string $size, string $fallback_alt = '' ): ?array {
		$img = wp_get_attachment_image_src( $id, $size );
		if ( ! $img ) {
			return null;
		}
		$alt = trim( (string) get_post_meta( $id, '_wp_attachment_image_alt', true ) );
		return array_filter(
			array(
				'src'    => $img[0],
				'width'  => (int) $img[1],
				'height' => (int) $img[2],
				'srcset' => (string) wp_get_attachment_image_srcset( $id, $size ),
				'sizes'  => '(max-width: 720px) 50vw, 33vw',
				'alt'    => '' !== $alt ? $alt : $fallback_alt,
			),
			static fn( $v ) => '' !== $v && 0 !== $v && null !== $v
		) + array( 'alt' => '' );
	}

	/** The lightbox media for an attachment: image (with srcset) or video file. */
	public static function media( int $id, string $size, string $caption = '' ): ?array {
		$mime = (string) get_post_mime_type( $id );
		if ( str_starts_with( $mime, 'video/' ) ) {
			$meta = wp_get_attachment_metadata( $id );
			return array_filter(
				array(
					'type'    => 'video',
					'src'     => (string) wp_get_attachment_url( $id ),
					'width'   => (int) ( $meta['width'] ?? 0 ),
					'height'  => (int) ( $meta['height'] ?? 0 ),
					'caption' => $caption,
				)
			);
		}
		$img = wp_get_attachment_image_src( $id, $size );
		if ( ! $img ) {
			return null;
		}
		return array_filter(
			array(
				'type'    => 'image',
				'src'     => $img[0],
				'width'   => (int) $img[1],
				'height'  => (int) $img[2],
				'srcset'  => (string) wp_get_attachment_image_srcset( $id, $size ),
				'sizes'   => '100vw',
				'caption' => $caption,
			)
		);
	}

	/** Term names of a taxonomy for a post, or []. */
	public static function terms( int $post_id, string $taxonomy ): array {
		$terms = get_the_terms( $post_id, $taxonomy );
		if ( ! is_array( $terms ) ) {
			return array();
		}
		return array_values( array_map( static fn( $t ) => html_entity_decode( $t->name, ENT_QUOTES ), $terms ) );
	}
}
