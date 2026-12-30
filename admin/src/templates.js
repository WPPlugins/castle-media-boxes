import { __ } from '@wordpress/i18n';

// Starter templates: a preset for `options` and `item`, plus the card style they start with (cardStyles.js; its
// skin and hover effects match `options`). The source is kept.
export const TEMPLATES = [
	{
		id: 'portfolio',
		style: 'clean',
		label: __( 'Portfolio', 'castle-media-boxes' ),
		options: { layout: 'masonry', columns: 3, gap: 20, skin: 'card', hover: { overlay: 'none', image: 'zoom' }, filters: [ { group: 'category' } ], load: { mode: 'button', initial: 9, step: 6 } },
		item: { fields: [ 'title', 'category' ] },
	},
	{
		id: 'gallery',
		style: 'photo',
		label: __( 'Photo gallery', 'castle-media-boxes' ),
		options: { layout: 'grid', columns: 4, gap: 8, aspectRatio: 1, skin: 'image', hover: { overlay: 'none', image: 'zoom' }, filters: [], load: { mode: 'all' } },
		item: { fields: [ 'title' ] },
	},
	{
		id: 'blog',
		style: 'clean',
		label: __( 'Blog posts', 'castle-media-boxes' ),
		options: {
			layout: 'grid',
			columns: 3,
			gap: 24,
			aspectRatio: 1.5,
			skin: 'card',
			hover: { overlay: 'none', image: 'zoom' },
			filters: [ { group: 'category' } ],
			load: { mode: 'button', initial: 6, step: 6 },
		},
		item: { fields: [ 'title', 'text', 'category', 'date' ], link: 'link' },
	},
];
