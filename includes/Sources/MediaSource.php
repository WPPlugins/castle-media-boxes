<?php
/**
 * Media library source: the attachments picked in the panel, in that order, with optional per-item overrides.
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes\Sources;

use CastlePlugins\MediaBoxes\Grid;
use CastlePlugins\MediaBoxes\GridPostType;
use CastlePlugins\MediaBoxes\ItemOverrides;

defined( 'ABSPATH' ) || exit;

final class MediaSource implements Source {

	public function page( array $source, Grid $grid, int $offset, int $count ): array {
		$all = $source['ids'] ?? array();
		$ids = array_slice( $all, max( 0, $offset ), max( 1, $count ) );
		if ( ! $ids ) {
			return array(
				'items' => array(),
				'total' => count( $all ),
			);
		}
		// One query primes the post and meta caches for every attachment.
		$posts = get_posts(
			array(
				'post_type'      => 'attachment',
				'post_status'    => 'inherit',
				'post__in'       => $ids,
				'orderby'        => 'post__in',
				'posts_per_page' => count( $ids ),
			)
		);
		update_object_term_cache( wp_list_pluck( $posts, 'ID' ), 'attachment' );

		$item_cfg  = $grid->config['item'];
		$overrides = $source['overrides'] ?? array();
		$items     = array();

		foreach ( $posts as $post ) {
			$o     = $overrides[ $post->ID ] ?? array();
			$title = $o['title'] ?? html_entity_decode( get_the_title( $post ), ENT_QUOTES );
			$text  = $o['text'] ?? wp_strip_all_tags( $post->post_excerpt ); // the attachment caption.
			$thumb = Attachment::thumb( $post->ID, $item_cfg['thumbSize'], $title );
			if ( ! $thumb ) {
				continue;
			}

			$item = array(
				'id'    => 'a' . $post->ID,
				'title' => $title,
				'text'  => $text,
				'date'  => mysql2date( 'c', $post->post_date_gmt, false ),
				'terms' => array( 'category' => Attachment::terms( $post->ID, GridPostType::MEDIA_TAX ) ),
				'thumb' => $thumb,
			);

			if ( 'lightbox' === $item_cfg['link'] ) {
				$item['media'] = Attachment::media( $post->ID, $item_cfg['imageSize'], $text );
			} elseif ( 'link' === $item_cfg['link'] ) {
				$href          = get_attachment_link( $post->ID );
				$item['media'] = array( 'type' => 'link', 'src' => $href );
				$item['link']  = array( 'href' => $href );
			}
			$item = ItemOverrides::apply( $item, $o, $item_cfg );
			$items[] = $item;
		}
		return array(
			'items' => $items,
			'total' => count( $all ),
		);
	}
}
