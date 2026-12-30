<?php
/**
 * Posts source: entries with their featured image. Other sources extend it (query_args, item).
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes\Sources;

use CastlePlugins\MediaBoxes\Grid;
use CastlePlugins\MediaBoxes\ItemOverrides;

defined( 'ABSPATH' ) || exit;

class PostsSource implements Source {

	public function page( array $source, Grid $grid, int $offset, int $count ): array {
		$none      = array(
			'items' => array(),
			'total' => 0,
		);
		$post_type = 'post';
		if ( ! post_type_exists( $post_type ) || ! is_post_type_viewable( $post_type ) ) {
			return $none;
		}
		$limit = (int) ( $source['limit'] ?? 50 );
		$count = min( $count, $limit - $offset );
		if ( $count <= 0 ) {
			return $none;
		}
		$taxonomy = $source['taxonomy'] ?? '';
		$args     = array(
			'post_type'           => $post_type,
			'post_status'         => 'publish',
			'posts_per_page'      => $count,
			'offset'              => max( 0, $offset ),
			'order'               => $source['order'] ?? 'DESC',
			'post__not_in'        => $source['exclude'] ?? array(), // phpcs:ignore WordPressVIPMinimum.Performance.WPQueryParams.PostNotIn_post__not_in -- entries the user left out; usually empty, at most a few ids.
			'ignore_sticky_posts' => true,
			'no_found_rows'       => false, // the total tells the grid how many items the server still has.
		);
		$args = array_merge( $args, $this->order_args( $source ) );

		// Without a fallback image, posts without a featured image are left out by the query itself, so the total
		// is right. With one, every post shows.
		$meta = array();
		if ( empty( $source['fallback'] ) ) {
			$meta[] = array(
				'key'     => '_thumbnail_id',
				'compare' => 'EXISTS',
			);
		}
		if ( $meta ) {
			$args['meta_query'] = array( 'relation' => 'AND' ) + $meta; // phpcs:ignore WordPress.DB.SlowDBQuery
		}
		if ( ! empty( $source['authors'] ) ) {
			$args['author__in'] = $source['authors'];
		}
		if ( ! empty( $source['include'] ) ) {
			$args['post__in'] = $source['include'];
		}
		if ( $taxonomy && ! empty( $source['terms'] ) && taxonomy_exists( $taxonomy ) ) {
			$args['tax_query'] = array( array( 'taxonomy' => $taxonomy, 'terms' => $source['terms'] ) ); // phpcs:ignore WordPress.DB.SlowDBQuery
		}
		$args = $this->query_args( $args, $source );

		$query = new \WP_Query( $args );
		update_post_thumbnail_cache( $query );
		$total = min( (int) $query->found_posts, $limit );

		$item_cfg = $grid->config['item'];
		$items    = array();
		foreach ( $query->posts as $post ) {
			$thumb_id = (int) get_post_thumbnail_id( $post ) ?: (int) ( $source['fallback'] ?? 0 );
			$title    = html_entity_decode( get_the_title( $post ), ENT_QUOTES );
			$thumb    = $thumb_id ? Attachment::thumb( $thumb_id, $item_cfg['thumbSize'], $title ) : null;
			if ( ! $thumb ) {
				continue;
			}
			// A password protected post shows its title and image, as in the blog, never its text: this markup is
			// public (the page and the items route). Neither does it show what its own settings say instead.
			$locked = '' !== (string) $post->post_password;
			$own    = ItemOverrides::for_post( $post->ID );
			if ( $locked ) {
				$own = ItemOverrides::without_content( $own );
			}
			$url  = (string) get_permalink( $post );
			$item = array(
				'id'     => 'p' . $post->ID,
				'title'  => $title,
				'text'   => $locked ? '' : wp_trim_words( wp_strip_all_tags( has_excerpt( $post ) ? $post->post_excerpt : strip_shortcodes( $post->post_content ) ), 30 ),
				'date'   => mysql2date( 'c', $post->post_date_gmt, false ),
				'author' => get_the_author_meta( 'display_name', (int) $post->post_author ),
				'terms'  => $taxonomy ? array( 'category' => Attachment::terms( $post->ID, $taxonomy ) ) : array(),
				'colors' => $taxonomy ? \CastlePlugins\MediaBoxes\TermColors::of_post( $post->ID, $taxonomy ) : array(),
				'thumb'  => $thumb,
				'link'   => array( 'href' => $url ),
			);
			if ( 'lightbox' === $item_cfg['link'] ) {
				$item['media'] = Attachment::media( $thumb_id, $item_cfg['imageSize'], $title );
			} elseif ( 'link' === $item_cfg['link'] ) {
				$item['media'] = array( 'type' => 'link', 'src' => $url );
			}
			$items[] = $this->item( ItemOverrides::apply( $item, $own, $item_cfg ), $post );
		}
		return array(
			'items' => $items,
			'total' => $total,
		);
	}

	/** WP_Query order arguments. Random order uses a seed, so the pages loaded later do not repeat items. */
	private function order_args( array $source ): array {
		$orderby = $source['orderby'] ?? 'date';
		switch ( $orderby ) {
			case 'rand':
				return array( 'orderby' => 'RAND(' . absint( $source['seed'] ?? 1 ) . ')' );
			case 'include':
				return array( 'orderby' => 'post__in' );
			case 'date':
			case 'title':
			case 'modified':
			case 'menu_order':
			case 'comment_count':
				return array( 'orderby' => $orderby );
			default:
				return array( 'orderby' => 'date' );
		}
	}

	/** Hook for subclasses to change the query. */
	protected function query_args( array $args, array $source ): array {
		return $args;
	}

	/** Hook for subclasses to add fields to an item. */
	protected function item( array $item, \WP_Post $post ): array {
		return $item;
	}
}
