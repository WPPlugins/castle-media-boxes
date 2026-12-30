<?php
/**
 * A color per category (SPEC 8.5): term meta `mbwp_color`, set on the category and tag screens, shown on the
 * card's category labels, the filter buttons and, if the grid asks, as the card's accent.
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes;

defined( 'ABSPATH' ) || exit;

final class TermColors {

	public const META = 'mbwp_color';

	/** Taxonomies with a color field. */
	public static function taxonomies(): array {
		$list = array( 'category', 'post_tag' );
		if ( class_exists( 'WooCommerce' ) ) {
			$list[] = 'product_cat';
			$list[] = 'product_tag';
		}
		return array_values( array_filter( (array) apply_filters( 'mbwp_color_taxonomies', $list ), 'taxonomy_exists' ) );
	}

	public static function register_hooks(): void {
		add_action( 'init', array( self::class, 'register' ), 20 );
	}

	public static function register(): void {
		foreach ( self::taxonomies() as $tax ) {
			register_term_meta(
				$tax,
				self::META,
				array(
					'type'              => 'string',
					'single'            => true,
					'show_in_rest'      => false,
					'sanitize_callback' => static fn( $v ) => (string) sanitize_hex_color( (string) $v ),
				)
			);
			if ( is_admin() ) {
				add_action( "{$tax}_add_form_fields", array( self::class, 'add_field' ) );
				add_action( "{$tax}_edit_form_fields", array( self::class, 'edit_field' ) );
				add_action( "created_{$tax}", array( self::class, 'save' ) );
				add_action( "edited_{$tax}", array( self::class, 'save' ) );
				add_filter( "manage_edit-{$tax}_columns", array( self::class, 'column' ) );
				add_filter( "manage_{$tax}_custom_column", array( self::class, 'column_value' ), 10, 3 );
			}
		}
		if ( is_admin() ) {
			add_action( 'admin_enqueue_scripts', array( self::class, 'assets' ) );
		}
	}

	public static function assets( string $hook ): void {
		if ( ! in_array( $hook, array( 'edit-tags.php', 'term.php' ), true ) ) {
			return;
		}
		$screen = get_current_screen();
		if ( ! $screen || ! in_array( $screen->taxonomy, self::taxonomies(), true ) ) {
			return;
		}
		wp_enqueue_style( 'wp-color-picker' );
		wp_enqueue_script( 'wp-color-picker' );
		wp_add_inline_script(
			'wp-color-picker',
			"jQuery(function($){var f=$('.mbwp-term-color');f.wpColorPicker();$(document).ajaxComplete(function(e,x,o){if(o&&o.data&&String(o.data).indexOf('action=add-tag')>-1&&x.responseXML&&!$(x.responseXML).find('wp_error').length){f.wpColorPicker('color','');f.val('');}});});"
		);
		wp_add_inline_style( 'wp-color-picker', '.column-mbwp_color{width:4em}.mbwp-swatch{display:inline-block;width:18px;height:18px;border-radius:50%;box-shadow:inset 0 0 0 1px rgb(0 0 0 / .15);vertical-align:middle}' );
	}

	private static function help(): string {
		return __( 'Media Boxes shows this color on the category labels and filter buttons of your grids.', 'castle-media-boxes' );
	}

	public static function add_field(): void {
		wp_nonce_field( 'mbwp_term_color', 'mbwp_term_color_nonce' );
		echo '<div class="form-field term-mbwp-color-wrap"><label for="mbwp-term-color">' . esc_html__( 'Color', 'castle-media-boxes' ) . '</label>';
		echo '<input type="text" class="mbwp-term-color" id="mbwp-term-color" name="mbwp_color" value="">';
		echo '<p>' . esc_html( self::help() ) . '</p></div>';
	}

	public static function edit_field( \WP_Term $term ): void {
		$value = (string) get_term_meta( $term->term_id, self::META, true );
		echo '<tr class="form-field term-mbwp-color-wrap"><th scope="row"><label for="mbwp-term-color">' . esc_html__( 'Color', 'castle-media-boxes' ) . '</label></th><td>';
		wp_nonce_field( 'mbwp_term_color', 'mbwp_term_color_nonce' );
		echo '<input type="text" class="mbwp-term-color" id="mbwp-term-color" name="mbwp_color" value="' . esc_attr( $value ) . '">';
		echo '<p class="description">' . esc_html( self::help() ) . '</p></td></tr>';
	}

	public static function save( int $term_id ): void {
		if ( ! isset( $_POST['mbwp_term_color_nonce'] ) || ! wp_verify_nonce( sanitize_key( wp_unslash( $_POST['mbwp_term_color_nonce'] ) ), 'mbwp_term_color' ) ) {
			return;
		}
		if ( ! current_user_can( 'edit_term', $term_id ) ) {
			return;
		}
		$hex = sanitize_hex_color( sanitize_text_field( wp_unslash( $_POST['mbwp_color'] ?? '' ) ) );
		if ( $hex ) {
			update_term_meta( $term_id, self::META, $hex );
		} else {
			delete_term_meta( $term_id, self::META );
		}
	}

	public static function column( array $columns ): array {
		$out = array();
		foreach ( $columns as $key => $label ) {
			$out[ $key ] = $label;
			if ( 'name' === $key ) {
				$out['mbwp_color'] = esc_html__( 'Color', 'castle-media-boxes' );
			}
		}
		return $out;
	}

	public static function column_value( string $content, string $column, int $term_id ): string {
		if ( 'mbwp_color' !== $column ) {
			return $content;
		}
		$hex = sanitize_hex_color( (string) get_term_meta( $term_id, self::META, true ) );
		return $hex ? '<span class="mbwp-swatch" style="background:' . esc_attr( $hex ) . '" title="' . esc_attr( $hex ) . '"></span>' : '';
	}

	/** Colors of a post's terms, by term name (the names the card shows). */
	public static function of_post( int $post_id, string $taxonomy ): array {
		$terms = get_the_terms( $post_id, $taxonomy );
		if ( ! is_array( $terms ) || ! in_array( $taxonomy, self::taxonomies(), true ) ) {
			return array();
		}
		$out = array();
		foreach ( $terms as $t ) {
			$hex = sanitize_hex_color( (string) get_term_meta( $t->term_id, self::META, true ) );
			if ( $hex ) {
				$out[ html_entity_decode( $t->name, ENT_QUOTES ) ] = $hex;
			}
		}
		return $out;
	}

	/** Every colored term of a taxonomy, by name. */
	public static function all( string $taxonomy ): array {
		if ( ! in_array( $taxonomy, self::taxonomies(), true ) ) {
			return array();
		}
		$terms = get_terms(
			array(
				'taxonomy'   => $taxonomy,
				'hide_empty' => false,
				'meta_key'   => self::META, // phpcs:ignore WordPress.DB.SlowDBQuery
				'number'     => 500,
			)
		);
		$out = array();
		foreach ( is_array( $terms ) ? $terms : array() as $t ) {
			$hex = sanitize_hex_color( (string) get_term_meta( $t->term_id, self::META, true ) );
			if ( $hex ) {
				$out[ html_entity_decode( $t->name, ENT_QUOTES ) ] = $hex;
			}
		}
		return $out;
	}

	/** The engine's slugify() (core/items.js), so a filter button can be found by its data-value. */
	public static function slug( string $label ): string {
		if ( class_exists( 'Normalizer' ) ) {
			$label = (string) \Normalizer::normalize( $label, \Normalizer::FORM_D );
			$label = (string) preg_replace( '/\p{M}+/u', '', $label );
		} else {
			$label = remove_accents( $label );
		}
		$label = mb_strtolower( $label );
		$label = (string) preg_replace( '/[^\p{L}\p{N}]+/u', '-', $label );
		return trim( $label, '-' );
	}
}
