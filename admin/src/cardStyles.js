import { __ } from '@wordpress/i18n';

// Built-in card styles (SPEC 8.1): one click sets the skin, the hover effects and the card design.
const ORDER = [ 'category', 'title', 'text', 'meta', 'button' ];

export const CARD_STYLES = [
	{
		id: 'clean',
		name: __( 'Clean card', 'castle-media-boxes' ),
		skin: 'card',
		hover: { overlay: 'none', image: 'zoom' },
		design: { order: ORDER, align: 'start', tokens: { radius: 14, shadow: 'soft' } },
	},
	{
		id: 'flat',
		name: __( 'Flat', 'castle-media-boxes' ),
		skin: 'plain',
		hover: { overlay: 'fade', image: 'none' },
		design: { order: ORDER, align: 'start', tokens: { radius: 0, shadow: 'none', contentPad: 12 } },
	},
	{
		id: 'editorial',
		name: __( 'Editorial', 'castle-media-boxes' ),
		skin: 'plain',
		hover: { overlay: 'none', image: 'color' }, // gray until pointed at (the engine's "color")
		design: { order: ORDER, align: 'start', tokens: { radius: 2, shadow: 'none', titleSize: 22, titleWeight: 500, labelsCaps: true } },
	},
	{
		id: 'centered',
		name: __( 'Centered', 'castle-media-boxes' ),
		skin: 'card',
		hover: { overlay: 'none', image: 'zoom-out' },
		design: { order: [ 'title', 'category', 'text', 'meta', 'button' ], align: 'center', tokens: { radius: 20, shadow: 'soft', contentPad: 20 } },
	},
	{
		id: 'bold-overlay',
		name: __( 'Bold overlay', 'castle-media-boxes' ),
		skin: 'overlay',
		hover: { overlay: 'none', image: 'zoom' },
		design: { order: ORDER, align: 'start', tokens: { radius: 10, overlay: '#000000', overlayOpacity: 45, titleSize: 20, titleWeight: 700 } },
	},
	{
		id: 'reveal',
		name: __( 'Reveal on hover', 'castle-media-boxes' ),
		skin: 'hover',
		hover: { overlay: 'slide-up', image: 'zoom' },
		design: { order: ORDER, align: 'center', tokens: { radius: 6, overlay: '#111111', overlayOpacity: 70 } },
	},
	{
		id: 'shop',
		name: __( 'Shop', 'castle-media-boxes' ),
		skin: 'card',
		hover: { overlay: 'none', image: 'zoom-out' },
		design: { order: [ 'category', 'title', 'meta', 'text', 'button' ], align: 'start', tokens: { radius: 10, shadow: 'soft', accent: '#c2410c', titleSize: 16 } },
	},
	{
		id: 'photo',
		name: __( 'Photo only', 'castle-media-boxes' ),
		skin: 'image',
		hover: { overlay: 'none', image: 'zoom' },
		design: { order: ORDER, align: 'start', tokens: { radius: 4 } },
	},
	{
		id: 'caption',
		name: __( 'Caption band', 'castle-media-boxes' ),
		skin: 'caption',
		hover: { overlay: 'none', image: 'zoom' },
		design: { order: ORDER, align: 'start', tokens: { radius: 4, titleSize: 15 } },
	},
];

/** The config with a card style applied: skin, hover effects, order, alignment and design tokens. */
export function withStyle( config, style, key = style.id ) {
	return {
		...config,
		options: { ...config.options, skin: style.skin, hover: { ...style.hover } },
		design: { ...( config.design || {} ), style: key, order: [ ...style.design.order ], align: style.design.align, tokens: { ...style.design.tokens } },
	};
}

/** A template's card style, if it names one. */
export const styleOf = ( template ) => CARD_STYLES.find( ( s ) => s.id === template?.style );
