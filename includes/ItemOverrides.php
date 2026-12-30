<?php
/**
 * Per-item settings (SPEC 8.3): what one image of a media grid, or one post or product, changes about its card.
 * Media grids keep them in source.overrides[attachment id]; posts and products in the post meta META.
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes;

use CastlePlugins\MediaBoxes\Sources\Attachment;

defined( 'ABSPATH' ) || exit;

final class ItemOverrides {

	public const META = '_mbwp_item';

	/** Extra lightbox images per item. */
	public const GALLERY_MAX = 50;

	public static function register_hooks(): void {
		add_action( 'init', array( self::class, 'register_meta' ) );
	}

	public static function register_meta(): void {
		register_meta(
			'post',
			self::META,
			array(
				'single'            => true,
				'type'              => 'object',
				'show_in_rest'      => false,
				'sanitize_callback' => array( self::class, 'sanitize' ),
				'auth_callback'     => static fn( $allowed, $key, $post_id ) => current_user_can( 'edit_post', (int) $post_id ),
			)
		);
	}

	/**
	 * Clean settings; empty values are left out, so an empty array means "nothing changed". Every edition of the
	 * plugin reads the same data, so all the keys are cleaned and kept here, also the ones this copy does not use.
	 *
	 * @param mixed $o Raw settings.
	 */
	public static function sanitize( $o ): array {
		if ( ! is_array( $o ) ) {
			return array();
		}
		$gallery = array();
		if ( isset( $o['gallery'] ) && is_array( $o['gallery'] ) ) {
			$gallery = array_slice( array_values( array_unique( array_filter( array_map( 'absint', $o['gallery'] ) ) ) ), 0, self::GALLERY_MAX );
		}
		return array_filter(
			array(
				'title'   => isset( $o['title'] ) ? sanitize_text_field( (string) $o['title'] ) : null,
				'text'    => isset( $o['text'] ) ? sanitize_textarea_field( (string) $o['text'] ) : null,
				'video'   => isset( $o['video'] ) ? esc_url_raw( trim( (string) $o['video'] ), array( 'http', 'https' ) ) : null,
				'link'    => isset( $o['link'] ) ? esc_url_raw( trim( (string) $o['link'] ) ) : null,
				'badge'   => isset( $o['badge'] ) ? mb_substr( sanitize_text_field( (string) $o['badge'] ), 0, 40 ) : null,
				'cols'    => ! empty( $o['cols'] ) ? max( 1, min( 4, (int) $o['cols'] ) ) : null,
				'rows'    => ! empty( $o['rows'] ) ? max( 1, min( 4, (int) $o['rows'] ) ) : null,
				'gallery' => $gallery ? $gallery : null,
			),
			static fn( $v ) => null !== $v && '' !== $v
		);
	}

	/** The saved settings of a post or product. */
	public static function for_post( int $post_id ): array {
		$o = get_post_meta( $post_id, self::META, true );
		return is_array( $o ) ? $o : array();
	}

	/**
	 * The settings of a password protected post without what stands in for its content: the card is public, so it
	 * shows no text, video or extra pictures of the post (SPEC 4.2).
	 */
	public static function without_content( array $o ): array {
		return array_diff_key( $o, array_flip( array( 'text', 'video', 'gallery' ) ) );
	}

	/**
	 * Apply settings to an engine item.
	 *
	 * @param array  $item Item data (SPEC 5).
	 * @param array  $o    Clean settings.
	 * @param array  $cfg  The grid's item config (link mode, imageSize).
	 */
	public static function apply( array $item, array $o, array $cfg ): array {
		if ( ! $o ) {
			return $item;
		}
		$mode = $cfg['link'] ?? 'lightbox';
		if ( isset( $o['title'] ) ) {
			$item['title'] = $o['title'];
		}
		if ( isset( $o['text'] ) ) {
			$item['text'] = $o['text'];
		}
		if ( ! empty( $o['link'] ) ) {
			if ( 'link' === $mode ) {
				$item['media'] = array(
					'type' => 'link',
					'src'  => $o['link'],
				);
				$item['link']  = array( 'href' => $o['link'] );
			} elseif ( isset( $item['link'] ) ) {
				$item['link']['href'] = $o['link']; // a post: its title and button go to the custom address.
			} else {
				$item['buttonHref'] = $o['link']; // an image: the button links out while the image opens the lightbox.
			}
		}
		if ( ! empty( $o['cols'] ) || ! empty( $o['rows'] ) ) {
			$item['span'] = array_filter(
				array(
					'cols' => $o['cols'] ?? null,
					'rows' => $o['rows'] ?? null,
				)
			);
		}
		return $item;
	}
}
