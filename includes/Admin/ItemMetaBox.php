<?php
/**
 * "Media Boxes" box on the edit screen of posts and products (SPEC 8.3): how this entry looks in every grid.
 * Works in the block editor (as a meta box) and in classic screens such as WooCommerce products.
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes\Admin;

use CastlePlugins\MediaBoxes\ItemOverrides;

defined( 'ABSPATH' ) || exit;

final class ItemMetaBox {

	private const NONCE = 'mbwp_item_nonce';
	private const FIELD = 'mbwp_item';

	public static function register_hooks(): void {
		add_action( 'add_meta_boxes', array( self::class, 'add' ) );
		add_action( 'save_post', array( self::class, 'save' ), 10, 2 );
		add_action( 'admin_enqueue_scripts', array( self::class, 'enqueue' ) );
	}

	/** The post types a grid can show, which get the box. */
	public static function post_types(): array {
		$types = array( 'post' );
		return $types;
	}

	public static function add(): void {
		foreach ( self::post_types() as $type ) {
			// Version 3 adds its own "Media Boxes Settings" box: name the version here, as the admin menu does.
			$title = __( 'Media Boxes', 'castle-media-boxes' );
			$title = defined( 'MEDIA_BOXES_PREFIX' ) ? __( 'Media Boxes 4.0', 'castle-media-boxes' ) : $title;
			add_meta_box( 'mbwp-item', $title, array( self::class, 'render' ), $type, 'side', 'low' );
		}
	}

	public static function enqueue( string $hook ): void {
		if ( ! in_array( $hook, array( 'post.php', 'post-new.php' ), true ) || ! in_array( get_current_screen()->post_type ?? '', self::post_types(), true ) ) {
			return;
		}
		wp_enqueue_style( 'mbwp-item-box', MBWP_URL . 'assets/item-box.css', array(), MBWP_VERSION );
	}

	public static function render( \WP_Post $post ): void {
		$o    = ItemOverrides::for_post( $post->ID );
		$name = static fn( string $key ) => self::FIELD . '[' . $key . ']';
		$val  = static fn( string $key ) => (string) ( $o[ $key ] ?? '' );
		wp_nonce_field( 'mbwp_item_' . $post->ID, self::NONCE );
		?>
		<div class="mbwp-box">
			<p class="mbwp-box__intro"><?php esc_html_e( 'How this entry looks in your Media Boxes grids. Leave a field empty to keep the default.', 'castle-media-boxes' ); ?></p>

			<p>
				<label for="mbwp-link"><?php esc_html_e( 'Link to', 'castle-media-boxes' ); ?></label>
				<input type="url" class="widefat" id="mbwp-link" name="<?php echo esc_attr( $name( 'link' ) ); ?>" value="<?php echo esc_attr( $val( 'link' ) ); ?>" placeholder="https://" aria-describedby="mbwp-link-help">
				<span class="description" id="mbwp-link-help"><?php esc_html_e( 'Empty: the title and button open this entry.', 'castle-media-boxes' ); ?></span>
			</p>

		</div>
		<?php
	}

	public static function save( int $post_id, \WP_Post $post ): void {
		if ( ! isset( $_POST[ self::NONCE ] ) || ! wp_verify_nonce( sanitize_key( wp_unslash( $_POST[ self::NONCE ] ) ), 'mbwp_item_' . $post_id ) ) {
			return;
		}
		if ( wp_is_post_autosave( $post_id ) || wp_is_post_revision( $post_id ) || ! current_user_can( 'edit_post', $post_id ) || ! in_array( $post->post_type, self::post_types(), true ) ) {
			return;
		}
		// Sanitized field by field in ItemOverrides::sanitize().
		$raw = isset( $_POST[ self::FIELD ] ) && is_array( $_POST[ self::FIELD ] ) ? wp_unslash( $_POST[ self::FIELD ] ) : array(); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
		$shown = array( 'link' ); // the settings this box edits.
		// Settings the box does not show keep the value they have (every edition of the plugin reads the same data).
		$raw   = array_intersect_key( $raw, array_flip( $shown ) ) + array_diff_key( ItemOverrides::for_post( $post_id ), array_flip( $shown ) );
		$clean = ItemOverrides::sanitize( $raw );
		if ( $clean ) {
			update_post_meta( $post_id, ItemOverrides::META, $clean );
		} else {
			delete_post_meta( $post_id, ItemOverrides::META );
		}
	}
}
