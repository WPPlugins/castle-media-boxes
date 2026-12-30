// Grid config helpers. The shape is documented in docs/SPEC.md, section 3.

// Engine defaults the panel displays when a key is not set (mirror of ../media-boxes DEFAULTS).
export const ENGINE_DEFAULTS = {
	layout: 'masonry',
	columns: 4,
	gap: 16,
	aspectRatio: 4 / 3,
	skin: 'card',
	hover: { overlay: 'fade', image: 'zoom' },
	enter: 'fade-up',
	load: { mode: 'button', initial: 12, step: 8 },
	filters: [],
	theme: 'light',
	showTerms: 'first',
	lightbox: {
		enabled: true,
		loop: true,
		counter: true,
		captions: true,
		thumbnails: true,
		zoom: true,
		slideshow: { enabled: true, autoStart: false, interval: 4000 },
		fullscreen: true,
		download: false,
		share: false,
		transition: 'slide',
	},
};

export const DEFAULT_CONFIG = {
	version: 1,
	source: { type: 'media', ids: [], overrides: {} },
	options: { layout: 'masonry', columns: 4, skin: 'card' },
	item: { fields: [ 'title', 'category' ], link: 'lightbox', imageSize: 'large', thumbSize: 'medium_large' },
	design: {
		order: [ 'category', 'title', 'text', 'meta', 'button' ],
		align: 'start',
		tokens: {},
		zones: { category: 'content', meta: 'content' },
		button: { show: false, label: '', action: 'link' },
		termColors: { labels: true, accent: false },
	},
};

export function getIn( obj, path, fallback ) {
	let cur = obj;
	for ( const key of path.split( '.' ) ) {
		if ( cur == null || typeof cur !== 'object' || ! ( key in cur ) ) {
			return fallback;
		}
		cur = cur[ key ];
	}
	return cur === undefined ? fallback : cur;
}

/** Immutable set: returns a copy of obj with path set to value (undefined removes the key). */
export function setIn( obj, path, value ) {
	const [ key, ...rest ] = path.split( '.' );
	// An empty settings object comes back from PHP as [] (json_encode of an empty array): a named key turns it
	// into an object again, or the value would be lost when the config is sent.
	const copy = Array.isArray( obj ) && /^\d+$/.test( key ) ? [ ...obj ] : { ...( obj || {} ) };
	if ( rest.length ) {
		copy[ key ] = setIn( copy[ key ], rest.join( '.' ), value );
	} else if ( value === undefined ) {
		delete copy[ key ];
	} else {
		copy[ key ] = value;
	}
	return copy;
}

/** Value of an engine option: the config value, else the engine default. */
export function opt( config, path ) {
	return getIn( config.options, path, getIn( ENGINE_DEFAULTS, path ) );
}
