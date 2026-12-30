<?php
/**
 * The "Media Boxes" Elementor widget (SPEC 6.1): pick a grid, optionally its colors; rendered by Renderer, like the
 * block and the shortcode. Loaded only from Elementor::register_widget(), when Elementor is active.
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes;

use Elementor\Controls_Manager;
use Elementor\Widget_Base;

defined( 'ABSPATH' ) || exit;

final class ElementorWidget extends Widget_Base {

	public function get_name(): string {
		return 'mediaboxes-grid';
	}

	public function get_title(): string {
		return __( 'Media Boxes', 'castle-media-boxes' );
	}

	public function get_icon(): string {
		return 'eicon-gallery-grid';
	}

	public function get_categories(): array {
		return array( 'general' );
	}

	public function get_keywords(): array {
		return array( 'media boxes', 'grid', 'gallery', 'portfolio', 'masonry', 'lightbox', 'filter' );
	}

	public function get_script_depends(): array {
		return array( Assets::HANDLE, 'mbwp-front' );
	}

	public function get_style_depends(): array {
		return array( Assets::HANDLE, 'mbwp-front' );
	}

	/** The grid is HTML from the server; no inner wrapper is needed. */
	public function has_widget_inner_wrapper(): bool {
		return false;
	}

	protected function register_controls(): void {
		$admin = admin_url( 'admin.php?page=' . Admin\Menu::SLUG );
		$grids = Elementor::grids();

		$this->start_controls_section( 'grid_section', array( 'label' => __( 'Grid', 'castle-media-boxes' ) ) );
		if ( $grids ) {
			$this->add_control(
				'grid',
				array(
					'label'   => __( 'Grid', 'castle-media-boxes' ),
					'type'    => Controls_Manager::SELECT,
					'options' => array( '' => __( 'Choose a grid', 'castle-media-boxes' ) ) + $grids,
					'default' => (string) array_key_first( $grids ),
				)
			);
			$this->add_control(
				'theme',
				array(
					'label'   => __( 'Colors', 'castle-media-boxes' ),
					'type'    => Controls_Manager::SELECT,
					'options' => array(
						''      => __( 'As set in the grid', 'castle-media-boxes' ),
						'light' => __( 'Light', 'castle-media-boxes' ),
						'dark'  => __( 'Dark', 'castle-media-boxes' ),
						'auto'  => __( 'As the device', 'castle-media-boxes' ),
					),
					'default' => '',
				)
			);
		}
		$this->add_control(
			'links',
			array(
				'type'            => Controls_Manager::RAW_HTML,
				'raw'             => $grids
					? sprintf(
						/* translators: 1: link to the grid list, 2: link to a new grid. */
						__( 'Change the grid itself (content, card, filters) in %1$s, or %2$s. Then press the refresh button of the preview.', 'castle-media-boxes' ),
						'<a href="' . esc_url( $admin ) . '" target="_blank">' . esc_html__( 'Media Boxes', 'castle-media-boxes' ) . '</a>',
						'<a href="' . esc_url( add_query_arg( 'grid', 'new', $admin ) ) . '" target="_blank">' . esc_html__( 'create a new one', 'castle-media-boxes' ) . '</a>'
					)
					: sprintf(
						/* translators: %s: link to a new grid. */
						__( 'There are no grids yet. %s, then come back and reload this page.', 'castle-media-boxes' ),
						'<a href="' . esc_url( add_query_arg( 'grid', 'new', $admin ) ) . '" target="_blank">' . esc_html__( 'Create a grid in Media Boxes', 'castle-media-boxes' ) . '</a>'
					),
				'content_classes' => 'elementor-descriptor',
			)
		);
		$this->end_controls_section();
	}

	protected function render(): void {
		$settings = $this->get_settings_for_display();
		$id       = absint( $settings['grid'] ?? 0 );
		$editing  = Elementor::editing();
		if ( ! $id ) {
			if ( $editing ) {
				echo '<p class="mbwp-notice">' . esc_html__( 'Media Boxes: choose a grid in the panel.', 'castle-media-boxes' ) . '</p>';
			}
			return;
		}
		$overrides = array();
		$theme     = (string) ( $settings['theme'] ?? '' );
		if ( in_array( $theme, array( 'light', 'dark', 'auto' ), true ) ) {
			$overrides['theme'] = $theme;
		}
		if ( $editing ) {
			$overrides['deepLink'] = array(
				'filter'   => false,
				'lightbox' => false,
			);
		}
		// Renderer escapes every value it prints (SPEC 5).
		echo Renderer::render( $id, $overrides ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
	}
}
