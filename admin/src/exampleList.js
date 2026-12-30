import { __ } from '@wordpress/i18n';
import { CARD_STYLES, withStyle } from './cardStyles';
import { DEFAULT_CONFIG } from './config';

/**
 * The example gallery (SPEC 14): grids made with the illustrations in assets/examples/. Each one shows a
 * different side of Media Boxes. `kinds` feed the filter chips. The server only receives the finished config and
 * the picture names (Examples::create()).
 */

const L = [ 'dawn-range', 'dunes', 'coast', 'lake-at-dusk', 'forest', 'canyon', 'snow-peak', 'palm-beach' ];
const B = [ 'arcade', 'stairs', 'tower', 'green-dome', 'lighthouse', 'row-houses', 'bridge', 'balcony' ];
const O = [ 'vases', 'plant', 'chair', 'fruit-bowl', 'lamp', 'teacups', 'books', 'clock' ];
// All 24, the three groups taking turns, so any first few rows look varied.
const ALL = L.flatMap( ( l, i ) => [ l, B[ i ], O[ i ] ] );
// The same pictures starting further along, so each example opens with different ones.
const rot = ( list, k ) => [ ...list.slice( k % list.length ), ...list.slice( 0, k % list.length ) ];

export const KINDS = [
	{ id: 'gallery', label: __( 'Galleries', 'castle-media-boxes' ) },
	{ id: 'portfolio', label: __( 'Portfolios', 'castle-media-boxes' ) },
	{ id: 'dark', label: __( 'Dark', 'castle-media-boxes' ) },
	{ id: 'browse', label: __( 'Filters and loading', 'castle-media-boxes' ) },
];

const tabs = [ { group: 'category', ui: 'tabs' } ];
const pills = [ { group: 'category' } ];

export const EXAMPLES = [
	// ---- Lite
	{
		id: 'studio-portfolio',
		name: __( 'Studio portfolio', 'castle-media-boxes' ),
		about: __( 'Masonry cards with category filters and a Load more button.', 'castle-media-boxes' ),
		kinds: [ 'portfolio', 'browse' ],
		pictures: ALL,
		style: 'clean',
		options: { layout: 'masonry', columns: 3, gap: 20, filters: pills, load: { mode: 'button', initial: 9, step: 6 } },
		item: { fields: [ 'title', 'category' ] },
	},
	{
		id: 'square-gallery',
		name: __( 'Square gallery', 'castle-media-boxes' ),
		about: __( 'Pictures only, in even squares. Click one for the lightbox with captions.', 'castle-media-boxes' ),
		kinds: [ 'gallery' ],
		pictures: rot( ALL, 3 ).slice( 0, 12 ),
		style: 'photo',
		options: { layout: 'grid', columns: 4, gap: 8, aspectRatio: 1, load: { mode: 'all' }, lightbox: { captions: true, counter: true } },
		item: { fields: [ 'title' ] },
	},
	{
		id: 'captions-on-hover',
		name: __( 'Captions on hover', 'castle-media-boxes' ),
		about: __( 'The title and caption slide up when you point at a picture.', 'castle-media-boxes' ),
		kinds: [ 'gallery' ],
		pictures: rot( ALL, 6 ).slice( 0, 15 ),
		style: 'reveal',
		options: { layout: 'masonry', columns: 4, gap: 12, filters: tabs, load: { mode: 'all' } },
		item: { fields: [ 'title', 'text' ] },
	},
	{
		id: 'editorial',
		name: __( 'Editorial', 'castle-media-boxes' ),
		about: __( 'Tall pictures, large titles and small capitals. Gray until you point at them.', 'castle-media-boxes' ),
		kinds: [ 'portfolio' ],
		pictures: rot( [ ...B, ...O ], 2 ).slice( 0, 12 ),
		style: 'editorial',
		options: { layout: 'grid', columns: 3, gap: 28, aspectRatio: 0.8, filters: tabs, load: { mode: 'all' } },
		item: { fields: [ 'category', 'title', 'text' ] },
	},
	{
		id: 'after-dark',
		name: __( 'After dark', 'castle-media-boxes' ),
		about: __( 'A dark grid with the title over each picture.', 'castle-media-boxes' ),
		kinds: [ 'gallery', 'dark' ],
		pictures: rot( ALL, 9 ),
		style: 'bold-overlay',
		options: { layout: 'masonry', columns: 3, gap: 16, theme: 'dark', filters: pills, enter: 'fade', load: { mode: 'button', initial: 9, step: 9 } },
		item: { fields: [ 'title', 'category' ] },
	},
	{
		id: 'centered-cards',
		name: __( 'Centered cards', 'castle-media-boxes' ),
		about: __( 'Rounded cards with the text centered, for a softer look.', 'castle-media-boxes' ),
		kinds: [ 'portfolio' ],
		pictures: rot( O, 3 ),
		style: 'centered',
		options: { layout: 'grid', columns: 4, gap: 24, aspectRatio: 1, load: { mode: 'all' } },
		item: { fields: [ 'title', 'text', 'category' ] },
	},
	{
		id: 'caption-band',
		name: __( 'Caption band', 'castle-media-boxes' ),
		about: __( 'Landscapes with the title on a band across the bottom.', 'castle-media-boxes' ),
		kinds: [ 'gallery' ],
		pictures: rot( L, 2 ),
		style: 'caption',
		options: { layout: 'grid', columns: 4, gap: 12, aspectRatio: '3/2', load: { mode: 'all' } },
		item: { fields: [ 'title' ] },
	},
	{
		id: 'contact-sheet',
		name: __( 'Contact sheet', 'castle-media-boxes' ),
		about: __( 'Six small squares per row with hardly any gap. Each one turns to color as you point at it.', 'castle-media-boxes' ),
		kinds: [ 'gallery' ],
		pictures: rot( ALL, 12 ),
		style: 'photo',
		options: { layout: 'grid', columns: 6, gap: 2, aspectRatio: 1, hover: { overlay: 'none', image: 'color' }, load: { mode: 'all' } },
		item: { fields: [ 'title' ] },
		tokens: { radius: 0 },
	},
	{
		id: 'two-columns',
		name: __( 'Two wide columns', 'castle-media-boxes' ),
		about: __( 'Few pictures, shown big, with room around them. The lightbox fades between them.', 'castle-media-boxes' ),
		kinds: [ 'portfolio' ],
		pictures: [ 'canyon', 'lighthouse', 'snow-peak', 'row-houses', 'forest', 'bridge' ],
		style: 'flat',
		options: { layout: 'masonry', columns: 2, gap: 36, load: { mode: 'all' }, lightbox: { transition: 'fade' } },
		item: { fields: [ 'title', 'text' ] },
		tokens: { titleSize: 22, contentPad: 16 },
	},
	{
		id: 'objects-catalogue',
		name: __( 'Catalogue', 'castle-media-boxes' ),
		about: __( 'Even cards with a dropdown filter that shows how many items each category has.', 'castle-media-boxes' ),
		kinds: [ 'portfolio', 'browse' ],
		pictures: [ ...rot( O, 5 ), ...rot( B, 5 ) ],
		style: 'shop',
		options: { layout: 'grid', columns: 4, gap: 20, aspectRatio: 1, filters: [ { group: 'category', ui: 'select', counts: true } ], load: { mode: 'all' } },
		item: { fields: [ 'title', 'category' ] },
	},
];

/** An example as a grid config (without the picture ids, which the server adds). */
export function exampleConfig( ex ) {
	const style = CARD_STYLES.find( ( s ) => s.id === ex.style );
	const base = {
		...DEFAULT_CONFIG,
		source: { type: 'media', ids: [], overrides: {} },
		options: { ...DEFAULT_CONFIG.options, ...ex.options, hover: undefined },
		item: { ...DEFAULT_CONFIG.item, link: 'lightbox', ...ex.item },
	};
	const styled = style ? withStyle( base, style ) : base;
	// An example may change one thing of its style (the hover, a token); the card then shows as custom.
	return {
		...styled,
		options: { ...styled.options, ...( ex.options.hover ? { hover: { ...styled.options.hover, ...ex.options.hover } } : {} ) },
		design: { ...styled.design, tokens: { ...styled.design.tokens, ...( ex.tokens || {} ) } },
	};
}
