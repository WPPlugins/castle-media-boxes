import {
	BaseControl,
	CheckboxControl,
	Dashicon,
	__experimentalNumberControl as NumberControl,
	FormTokenField,
	RangeControl,
	SelectControl,
	TextControl,
	ToggleControl,
	__experimentalToggleGroupControl as ToggleGroupControl,
	__experimentalToggleGroupControlOption as ToggleGroupControlOption,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import Fold from './Fold';
import MediaPicker from './MediaPicker';
import QueryMore from './QueryMore';
import { ENGINE_DEFAULTS, getIn, opt, setIn } from './config';
import { TEMPLATES } from './templates';
import { styleOf, withStyle } from './cardStyles';
import { FilterSketch, HoverSketch, LayoutSketch, LoadSketch, TemplateSketch, ThemeSketch, TileGroup, useReadableImage } from './Tiles';
import LightboxSketch from './LightboxSketch';

const common = { __nextHasNoMarginBottom: true };

// ---------------------------------------------------------------- small bound controls

function Select( { config, update, path, label, options, help, root = 'options' } ) {
	const value = root === 'options' ? opt( config, path ) : getIn( config[ root ], path );
	return (
		<SelectControl
			{ ...common }
			__next40pxDefaultSize
			label={ label }
			help={ help }
			value={ String( value ) }
			options={ options.map( ( [ v, l ] ) => ( { value: String( v ), label: l } ) ) }
			onChange={ ( v ) => {
				const match = options.find( ( [ o ] ) => String( o ) === v );
				update( setIn( config, `${ root }.${ path }`, match ? match[ 0 ] : v ) );
			} }
		/>
	);
}

function Toggle( { config, update, path, label, help } ) {
	return (
		<ToggleControl
			{ ...common }
			label={ label }
			help={ help }
			checked={ !! opt( config, path ) }
			onChange={ ( v ) => update( setIn( config, `options.${ path }`, v ) ) }
		/>
	);
}

function Range( { config, update, path, label, min, max, step = 1, help } ) {
	return (
		<RangeControl
			{ ...common }
			__next40pxDefaultSize
			label={ label }
			help={ help }
			min={ min }
			max={ max }
			step={ step }
			value={ Number( opt( config, path ) ) }
			onChange={ ( v ) => update( setIn( config, `options.${ path }`, v ?? undefined ) ) }
		/>
	);
}

function Section( { title, children } ) {
	return (
		<fieldset className="mbwp-section">
			{ title && <legend className="mbwp-section__title">{ title }</legend> }
			<div className="mbwp-section__body">{ children }</div>
		</fieldset>
	);
}

// ---------------------------------------------------------------- Content

const FIELDS = [
	[ 'title', __( 'Title', 'castle-media-boxes' ) ],
	[ 'text', __( 'Text', 'castle-media-boxes' ) ],
	[ 'category', __( 'Categories', 'castle-media-boxes' ) ],
	[ 'date', __( 'Date', 'castle-media-boxes' ) ],
	[ 'author', __( 'Author', 'castle-media-boxes' ) ],
];

// WordPress image size slugs in words; theme and plugin sizes keep their name, made readable.
const SIZE_NAMES = {
	thumbnail: __( 'Thumbnail (small, square)', 'castle-media-boxes' ),
	medium: __( 'Medium', 'castle-media-boxes' ),
	medium_large: __( 'Medium large (768 px)', 'castle-media-boxes' ),
	large: __( 'Large', 'castle-media-boxes' ),
	'1536x1536': __( 'Extra large (1536 px)', 'castle-media-boxes' ),
	'2048x2048': __( 'Huge (2048 px)', 'castle-media-boxes' ),
	full: __( 'Original upload', 'castle-media-boxes' ),
};
const SOURCE_ICONS = {
	media: 'format-gallery',
	posts: 'admin-post',
};

const sizeLabel = ( s ) => SIZE_NAMES[ s ] || s.replace( /[-_]+/g, ' ' ).replace( /^./, ( c ) => c.toUpperCase() );

export function ContentTab( { config, update, sources, focusItem, onSelectItem } ) {
	const source = config.source;
	const type = source.type;
	let postsLabel = __( 'Blog posts', 'castle-media-boxes' );
	const typeOptions = [
		[ 'media', __( 'Images', 'castle-media-boxes' ) ],
		[ 'posts', postsLabel ],
	];
	// A grid of entries: its settings are the query (PostsSettings, PostsOrder).
	let entries = type === 'posts';
	const setSourceType = ( v ) => {
		// Switching away and back keeps the picked media and their item settings while the editor is open.
		// `kept` rides along in the config; the server drops it on save (Grid::sanitize).
		const kept = source.type === 'media' ? { ids: source.ids || [], overrides: source.overrides || {} } : source.kept;
		const next = { type: v };
		if ( v === 'media' ) {
			Object.assign( next, kept || { ids: [], overrides: {} } );
		} else {
			next.kept = kept;
			Object.assign( next, { postType: 'post', taxonomy: 'category', terms: [], orderby: 'date', order: 'DESC', limit: 50 } );
		}
		update( setIn( config, 'source', next ) );
	};

	const fields = config.item.fields;
	const toggleField = ( f, on ) =>
		update( setIn( config, 'item.fields', on ? [ ...fields, f ] : fields.filter( ( x ) => x !== f ) ) );
	let showSizes = sources?.imageSizes?.length > 0;

	return (
		<>
			<Section title={ __( 'What the grid shows', 'castle-media-boxes' ) }>
				<TileGroup
					className="mbwp-source"
					label={ __( 'Content source', 'castle-media-boxes' ) }
					value={ type }
					columns={ typeOptions.length }
					options={ typeOptions.map( ( [ value, label ] ) => ( { value, label, art: <Dashicon icon={ SOURCE_ICONS[ value ] } /> } ) ) }
					onChange={ setSourceType }
				/>
				{ type === 'media' && (
					<MediaPicker
						ids={ source.ids || [] }
						overrides={ source.overrides }
						linkMode={ config.item.link }
						focus={ focusItem }
						onSelect={ onSelectItem }
						onChange={ ( ids, overrides ) => update( setIn( setIn( config, 'source.ids', ids ), 'source.overrides', overrides ?? source.overrides ) ) }
						onOverrides={ ( overrides ) => update( setIn( config, 'source.overrides', overrides ) ) }
					/>
				) }
				{ entries && <PostsSettings config={ config } update={ update } sources={ sources } /> }
			</Section>
			{ entries && (
				<Section title={ __( 'Order and amount', 'castle-media-boxes' ) }>
					<PostsOrder config={ config } update={ update } sources={ sources } />
				</Section>
			) }
			<Section title={ __( 'On each item', 'castle-media-boxes' ) }>
				<BaseControl { ...common } label={ __( 'Show', 'castle-media-boxes' ) } id="mbwp-fields">
					<div className="mbwp-checks">
						{ FIELDS
							.map( ( [ f, label ] ) => (
								<CheckboxControl { ...common } key={ f } label={ label } checked={ fields.includes( f ) } onChange={ ( on ) => toggleField( f, on ) } />
							) ) }
					</div>
				</BaseControl>
				<Select
					config={ config }
					update={ update }
					root="item"
					path="link"
					label={ __( 'Clicking the image', 'castle-media-boxes' ) }
					options={ [
						[ 'lightbox', __( 'Opens the lightbox', 'castle-media-boxes' ) ],
						[
							'link',
							{
								media: __( 'Opens the attachment page', 'castle-media-boxes' ),
							}[ type ] || __( 'Opens the post', 'castle-media-boxes' ),
						],
						[ 'none', __( 'Does nothing', 'castle-media-boxes' ) ],
					] }
				/>
				{ showSizes && (
					<>
						<Select config={ config } update={ update } root="item" path="thumbSize" label={ __( 'Grid image size', 'castle-media-boxes' ) } options={ sources.imageSizes.map( ( s ) => [ s, sizeLabel( s ) ] ) } />
						<Select config={ config } update={ update } root="item" path="imageSize" label={ __( 'Lightbox image size', 'castle-media-boxes' ) } options={ sources.imageSizes.map( ( s ) => [ s, sizeLabel( s ) ] ) } />
					</>
				) }
			</Section>
		</>
	);
}

// What "How many" means with the chosen loading (SPEC 4.2).
function serverHelp( config ) {
	const load = { ...ENGINE_DEFAULTS.load, ...( config.options?.load || {} ) };
	let all = load.mode === 'all';
	if ( ! all ) {
		const first = Math.max( 24, load.initial + load.step );
		return sprintf( __( 'The first %d come with the page; the rest load as visitors ask for more.', 'castle-media-boxes' ), first );
	}
	return __( 'All of them come with the page. For big grids, choose Load more in the Loading tab.', 'castle-media-boxes' );
}

// Sort choices in words: one list instead of "order by" + "order" (SPEC 8.7).
const SORTS = [
	[ 'date:DESC', __( 'Newest first', 'castle-media-boxes' ) ],
	[ 'date:ASC', __( 'Oldest first', 'castle-media-boxes' ) ],
	[ 'title:ASC', __( 'Title, A to Z', 'castle-media-boxes' ) ],
	[ 'title:DESC', __( 'Title, Z to A', 'castle-media-boxes' ) ],
	[ 'modified:DESC', __( 'Recently updated', 'castle-media-boxes' ) ],
	[ 'comment_count:DESC', __( 'Most commented', 'castle-media-boxes' ) ],
	[ 'menu_order:ASC', __( 'Menu order', 'castle-media-boxes' ) ],
	[ 'rand:DESC', __( 'Random', 'castle-media-boxes' ) ],
];
const AMOUNTS = [ 12, 24, 50, 100 ];

/** The entries of a grid that shows posts: which ones (type, categories) and how they are sorted. */
function PostsSettings( { config, update, sources } ) {
	const source = config.source;
	const postTypes = sources?.postTypes || [];
	const pt = postTypes.find( ( p ) => p.name === source.postType );
	const taxes = pt?.taxonomies || [];
	const tax = taxes.find( ( t ) => t.name === source.taxonomy );
	const terms = tax?.terms || [];
	const picked = source.terms || [];
	const set = ( path, value ) => update( setIn( config, `source.${ path }`, value ) );
	const toggleTerm = ( id ) => set( 'terms', picked.includes( id ) ? picked.filter( ( x ) => x !== id ) : [ ...picked, id ] );
	let fromLabel = __( 'Entries from', 'castle-media-boxes' );
	let fromAllLabel = __( 'Entries from (empty: all)', 'castle-media-boxes' );

	return (
		<>
			{ taxes.length > 1 && (
				<SelectControl
					{ ...common }
					__next40pxDefaultSize
					label={ __( 'Group them by', 'castle-media-boxes' ) }
					help={ __( 'Used for the filter buttons and the label on each card.', 'castle-media-boxes' ) }
					value={ source.taxonomy }
					options={ taxes.map( ( t ) => ( { value: t.name, label: t.label } ) ) }
					onChange={ ( v ) => update( setIn( setIn( config, 'source.taxonomy', v ), 'source.terms', [] ) ) }
				/>
			) }
			{ terms.length > 0 && terms.length <= 30 && (
				<fieldset className="mbwp-terms">
					<legend className="mbwp-tiles__label">{ fromLabel }</legend>
					<div className="mbwp-terms__list">
						<button type="button" className="mbwp-term-chip" aria-pressed={ ! picked.length } onClick={ () => set( 'terms', [] ) }>
							{ __( 'All', 'castle-media-boxes' ) }
						</button>
						{ terms.map( ( t ) => (
							<button key={ t.id } type="button" className="mbwp-term-chip" aria-pressed={ picked.includes( t.id ) } onClick={ () => toggleTerm( t.id ) }>
								{ t.color && <span className="mbwp-term-chip__dot" style={ { background: t.color } } /> }
								{ t.name }
								<span className="mbwp-term-chip__count">{ t.count }</span>
							</button>
						) ) }
					</div>
				</fieldset>
			) }
			{ terms.length > 30 && (
				<FormTokenField
					{ ...common }
					__next40pxDefaultSize
					label={ fromAllLabel }
					value={ picked.map( ( id ) => terms.find( ( t ) => t.id === id )?.name ).filter( Boolean ) }
					suggestions={ terms.map( ( t ) => t.name ) }
					onChange={ ( names ) => set( 'terms', names.map( ( n ) => terms.find( ( t ) => t.name === ( n.value ?? n ) )?.id ).filter( Boolean ) ) }
					__experimentalExpandOnFocus
				/>
			) }
		</>
	);
}

/** How a grid that shows posts sorts its entries and how many it takes (SPEC 8.7). */
function PostsOrder( { config, update, sources } ) {
	const source = config.source;
	const set = ( path, value ) => update( setIn( config, `source.${ path }`, value ) );
	const sorts = [
		...SORTS,
		...( source.include?.length ? [ [ 'include:ASC', __( 'The order I picked', 'castle-media-boxes' ) ] ] : [] ),
	];
	const current = `${ source.orderby || 'date' }:${ source.order || 'DESC' }`;
	let value = sorts.find( ( [ v ] ) => v === current )?.[ 0 ] ?? `${ source.orderby }:${ source.order }`;
	const amount = AMOUNTS.includes( source.limit ) ? String( source.limit ) : source.limit >= 1000 ? 'all' : 'other';
	const [ other, setOther ] = useState( amount === 'other' );

	return (
		<>
			<SelectControl
				{ ...common }
				__next40pxDefaultSize
				label={ __( 'Sort', 'castle-media-boxes' ) }
				value={ value }
				options={ sorts.map( ( [ v, label ] ) => ( { value: v, label } ) ) }
				onChange={ ( v ) => {
					const [ orderby, order ] = v.split( ':' );
					update( setIn( setIn( config, 'source.orderby', orderby ), 'source.order', order ) );
				} }
			/>
			<ToggleGroupControl
				{ ...common }
				__next40pxDefaultSize
				isBlock
				label={ __( 'How many', 'castle-media-boxes' ) }
				value={ other ? 'other' : amount }
				onChange={ ( v ) => {
					setOther( v === 'other' );
					if ( v === 'all' ) {
						set( 'limit', 1000 );
					} else if ( v !== 'other' ) {
						set( 'limit', Number( v ) );
					}
				} }
			>
				{ AMOUNTS.map( ( n ) => (
					<ToggleGroupControlOption key={ n } value={ String( n ) } label={ String( n ) } />
				) ) }
				<ToggleGroupControlOption value="all" label={ __( 'All', 'castle-media-boxes' ) } />
				<ToggleGroupControlOption value="other" label={ __( 'Other', 'castle-media-boxes' ) } />
			</ToggleGroupControl>
			{ other && (
				<NumberControl
					{ ...common }
					__next40pxDefaultSize
					label={ __( 'Exact number', 'castle-media-boxes' ) }
					min={ 1 }
					max={ 1000 }
					value={ source.limit }
					onChange={ ( v ) => set( 'limit', Math.max( 1, Math.min( 1000, Number( v ) || 1 ) ) ) }
				/>
			) }
			<p className="mbwp-help">{ serverHelp( config ) }</p>
			<QueryMore config={ config } update={ update } sources={ sources } />
		</>
	);
}

// ---------------------------------------------------------------- Layout

const RATIOS = [
	[ 1, __( 'Square (1:1)', 'castle-media-boxes' ) ],
	[ '4/3', __( 'Landscape (4:3)', 'castle-media-boxes' ) ],
	[ '3/2', __( 'Landscape (3:2)', 'castle-media-boxes' ) ],
	[ '16/9', __( 'Wide (16:9)', 'castle-media-boxes' ) ],
	[ '3/4', __( 'Portrait (3:4)', 'castle-media-boxes' ) ],
	[ '4/5', __( 'Portrait (4:5)', 'castle-media-boxes' ) ],
];

export function LayoutTab( { config, update, sample } ) {
	const images = sample?.images || [];
	let layout = opt( config, 'layout' );
	const ratio = opt( config, 'aspectRatio' );
	const ratioValue = RATIOS.find( ( [ v ] ) => String( v ) === String( ratio ) ) ? ratio : '4/3';
	const layouts = [
		[ 'masonry', __( 'Masonry', 'castle-media-boxes' ) ],
		[ 'grid', __( 'Grid', 'castle-media-boxes' ) ],
	];
	// A grid saved by another edition can have a layout that this one lacks: the engine shows it as masonry.
	if ( ! layouts.some( ( [ id ] ) => id === layout ) ) {
		layout = 'masonry';
	}
	let hasColumns = true;
	let hasShape = layout === 'grid';
	const current = TEMPLATES.find( ( t ) => Object.entries( t.options ).every( ( [ k, v ] ) => JSON.stringify( config.options?.[ k ] ) === JSON.stringify( v ) ) );
	const applyTemplate = ( t ) => {
		const next = { ...config, options: { ...t.options, theme: config.options.theme }, item: { ...config.item, ...t.item } };
		update( styleOf( t ) ? withStyle( next, styleOf( t ) ) : next, { announce: sprintf( __( 'Template "%s" applied.', 'castle-media-boxes' ), t.label ) } );
	};

	return (
		<>
			<Section title={ __( 'Start from a template', 'castle-media-boxes' ) }>
				<TileGroup
					label={ __( 'Templates', 'castle-media-boxes' ) }
					value={ current?.id ?? '' }
					options={ TEMPLATES
						.map( ( t ) => ( { value: t.id, label: t.label, art: <TemplateSketch template={ t } images={ images } /> } ) ) }
					onChange={ ( id ) => applyTemplate( TEMPLATES.find( ( t ) => t.id === id ) ) }
					help={ __( 'A template replaces the layout, style, filter and loading settings. Your content stays. Ctrl+Z undoes it.', 'castle-media-boxes' ) }
				/>
			</Section>
			<Section title={ __( 'Layout', 'castle-media-boxes' ) }>
				<TileGroup
					label={ __( 'Layout type', 'castle-media-boxes' ) }
					value={ layout }
					options={ layouts.map( ( [ value, label ] ) => ( { value, label, art: <LayoutSketch layout={ value } images={ images } /> } ) ) }
					onChange={ ( v ) => {
						const next = setIn( config, 'options.layout', v );
						update( next );
					} }
				/>
				{ hasColumns && (
					<Range config={ config } update={ update } path="columns" label={ __( 'Columns', 'castle-media-boxes' ) } min={ 1 } max={ 8 } help={ __( 'On smaller screens the grid uses fewer columns by itself.', 'castle-media-boxes' ) } />
				) }
				{ hasShape && (
					<SelectControl
						{ ...common }
						__next40pxDefaultSize
						label={ __( 'Cell shape', 'castle-media-boxes' ) }
						value={ String( ratioValue ) }
						options={ RATIOS.map( ( [ v, l ] ) => ( { value: String( v ), label: l } ) ) }
						onChange={ ( v ) => update( setIn( config, 'options.aspectRatio', v === '1' ? 1 : v ) ) }
					/>
				) }
				<Range config={ config } update={ update } path="gap" label={ __( 'Space between items (px)', 'castle-media-boxes' ) } min={ 0 } max={ 60 } />
			</Section>
			<Section title={ __( 'Light or dark', 'castle-media-boxes' ) }>
				<StyleTab config={ config } update={ update } sample={ sample } part="theme" />
			</Section>
		</>
	);
}

// ---------------------------------------------------------------- Style

/**
 * The item and effect settings of the Card tab. `part` 'items': item style and light or dark, right under the card
 * styles (the choice that changes the card most). `part` 'effects': hover effects and animation, further down.
 */
export function StyleTab( { config, update, sample, Thumb, part } ) {
	const readable = useReadableImage( sample?.images );
	const image = sample?.src;
	const skinTiles = (
		<TileGroup
					label={ __( 'Item style', 'castle-media-boxes' ) }
					value={ opt( config, 'skin' ) }
					options={ [
						[ 'card', __( 'Card', 'castle-media-boxes' ) ],
						[ 'plain', __( 'Plain', 'castle-media-boxes' ) ],
						[ 'caption', __( 'Caption', 'castle-media-boxes' ) ],
						[ 'overlay', __( 'Overlay', 'castle-media-boxes' ) ],
						[ 'hover', __( 'On hover', 'castle-media-boxes' ) ],
						[ 'image', __( 'Image only', 'castle-media-boxes' ) ],
					].map( ( [ value, label ] ) => ( { value, label, art: Thumb ? <Thumb style={ { skin: value, design: config.design } } sample={ sample } /> : null } ) ) }
					onChange={ ( v ) => update( setIn( config, 'options.skin', v ) ) }
					help={ __( 'Where the text sits: below the image, on a band, over it, or only on hover.', 'castle-media-boxes' ) }
		/>
	);
	const themeTiles = (
		<TileGroup
					label={ __( 'Background and text', 'castle-media-boxes' ) }
					value={ opt( config, 'theme' ) }
					options={ [
						[ 'light', __( 'Light', 'castle-media-boxes' ) ],
						[ 'dark', __( 'Dark', 'castle-media-boxes' ) ],
						[ 'auto', __( 'As the device', 'castle-media-boxes' ) ],
					].map( ( [ value, label ] ) => ( { value, label, art: <ThemeSketch theme={ value } image={ image } /> } ) ) }
					onChange={ ( v ) => update( setIn( config, 'options.theme', v ) ) }
					help={ __( '"As the device" follows each visitor\'s light or dark setting.', 'castle-media-boxes' ) }
		/>
	);
	// The Card tab shows the item style only for a custom card, and light or dark always (SPEC 8.7).
	if ( part === 'skin' ) {
		return (
			<Fold id="items" title={ __( 'Item style', 'castle-media-boxes' ) } initialOpen>
				{ skinTiles }
			</Fold>
		);
	}
	// Light or dark is for the whole grid: it sits in the Layout tab.
	if ( part === 'theme' ) {
		return (
			<>
				{ themeTiles }
				{ opt( config, 'theme' ) !== 'light' && (
					<ToggleControl
						__nextHasNoMarginBottom
						className="mbwp-backdrop-toggle"
						label={ __( 'Dark background behind the grid', 'castle-media-boxes' ) }
						help={ __( 'Keeps a dark grid readable on a light page. Turn it off if your page is already dark.', 'castle-media-boxes' ) }
						checked={ config.design?.backdrop !== false }
						onChange={ ( v ) => update( setIn( config, 'design.backdrop', v ) ) }
					/>
				) }
			</>
		);
	}
	if ( part === 'items' ) {
		return (
			<Fold id="items" title={ __( 'Item style and light or dark', 'castle-media-boxes' ) } initialOpen>
				{ skinTiles }
				{ themeTiles }
			</Fold>
		);
	}
	const hover = (
			<Fold id="hover" title={ __( 'Hover effects', 'castle-media-boxes' ) }>
				<p className="mbwp-help">{ __( 'Point at a picture to see the effect.', 'castle-media-boxes' ) }</p>
				{ (
					<TileGroup
						className="is-compact"
						columns={ 4 }
						label={ __( 'Over the image', 'castle-media-boxes' ) }
						value={ opt( config, 'hover.overlay' ) }
						options={ [
							[ 'none', __( 'None', 'castle-media-boxes' ) ],
							[ 'fade', __( 'Fade', 'castle-media-boxes' ) ],
							[ 'slide-up', __( 'Slide up', 'castle-media-boxes' ) ],
							[ 'slide-down', __( 'Slide down', 'castle-media-boxes' ) ],
							[ 'slide-left', __( 'Slide left', 'castle-media-boxes' ) ],
							[ 'slide-right', __( 'Slide right', 'castle-media-boxes' ) ],
							[ 'reveal', __( 'Reveal', 'castle-media-boxes' ) ],
							[ 'zoom', __( 'Zoom', 'castle-media-boxes' ) ],
							[ 'blur', __( 'Blur', 'castle-media-boxes' ) ],
							[ 'direction', __( 'From the mouse', 'castle-media-boxes' ) ],
						].map( ( [ value, label ] ) => ( { value, label, art: <HoverSketch kind="overlay" effect={ value } image={ readable || image } title={ sample?.title } /> } ) ) }
						onChange={ ( v ) => update( setIn( config, 'options.hover.overlay', v ) ) }
					/>
				) }
				<TileGroup
					className="is-compact"
					columns={ 4 }
					label={ __( 'The image', 'castle-media-boxes' ) }
					value={ opt( config, 'hover.image' ) }
					options={ [
						[ 'none', __( 'None', 'castle-media-boxes' ) ],
						[ 'zoom', __( 'Zoom in', 'castle-media-boxes' ) ],
						[ 'zoom-out', __( 'Zoom out', 'castle-media-boxes' ) ],
						[ 'color', __( 'Gray to color', 'castle-media-boxes' ) ],
						[ 'grayscale', __( 'Color to gray', 'castle-media-boxes' ) ],
						[ 'blur', __( 'Blur', 'castle-media-boxes' ) ],
						[ 'tilt', __( '3D tilt', 'castle-media-boxes' ) ],
					].map( ( [ value, label ] ) => ( { value, label, art: <HoverSketch kind="image" effect={ value } image={ readable || image } /> } ) ) }
					onChange={ ( v ) => update( setIn( config, 'options.hover.image', v ) ) }
				/>
			</Fold>
	);
	const animationSelect = (
				<Select
					config={ config }
					update={ update }
					path="enter"
					label={ __( 'Items appear with', 'castle-media-boxes' ) }
					options={ [
						[ 'fade-up', __( 'Fade and rise', 'castle-media-boxes' ) ],
						[ 'fade', __( 'Fade', 'castle-media-boxes' ) ],
						[ 'scale', __( 'Scale', 'castle-media-boxes' ) ],
						[ 'flip', __( 'Flip', 'castle-media-boxes' ) ],
						[ 'none', __( 'No animation', 'castle-media-boxes' ) ],
					] }
				/>
	);
	// How items appear sits in the Loading tab.
	if ( part === 'animation-select' ) {
		return animationSelect;
	}
	const animation = (
			<Fold id="animation" title={ __( 'Animation', 'castle-media-boxes' ) }>
				{ animationSelect }
			</Fold>
	);
	if ( part === 'hover' ) {
		return hover;
	}
	if ( part === 'animation' ) {
		return animation;
	}
	return (
		<>
			{ hover }
			{ animation }
		</>
	);
}

// ---------------------------------------------------------------- Filters

const FILTER_LOOKS = [
	[ 'pills', __( 'Buttons', 'castle-media-boxes' ) ],
	[ 'tabs', __( 'Tabs', 'castle-media-boxes' ) ],
	[ 'select', __( 'Dropdown', 'castle-media-boxes' ) ],
];

export function FiltersTab( {
	config,
	update,
} ) {
	const filters = opt( config, 'filters' ) || [];
	const cat = filters.find( ( f ) => f.group === 'category' );
	const setFilters = ( next ) => update( setIn( config, 'options.filters', next ) );
	const setCat = ( patch ) => {
		const next = patch === null ? filters.filter( ( f ) => f.group !== 'category' ) : [ { ...( cat || { group: 'category' } ), ...patch }, ...filters.filter( ( f ) => f.group !== 'category' ) ];
		setFilters( next );
	};
	// What the category filter starts with when it is turned on.
	let catStart = {};

	return (
		<>
			<Section title={ __( 'Category filter', 'castle-media-boxes' ) }>
				<ToggleControl { ...common } label={ __( 'Show filter buttons', 'castle-media-boxes' ) } help={ __( 'One button per category of the items in the grid.', 'castle-media-boxes' ) } checked={ !! cat } onChange={ ( on ) => setCat( on ? catStart : null ) } />
				{ cat && (
					<>
						<TileGroup
							label={ __( 'Look', 'castle-media-boxes' ) }
							value={ cat.ui || 'pills' }
							options={ FILTER_LOOKS.map( ( [ value, label ] ) => ( { value, label, art: <FilterSketch ui={ value } /> } ) ) }
							onChange={ ( v ) => setCat( { ui: v } ) }
						/>
						<ToggleControl { ...common } label={ __( 'Show how many items each has', 'castle-media-boxes' ) } checked={ !! cat.counts } onChange={ ( v ) => setCat( { counts: v } ) } />
					</>
				) }
			</Section>
		</>
	);
}

// ---------------------------------------------------------------- Loading

export function LoadingTab( { config, update } ) {
	let mode = opt( config, 'load.mode' );
	const modes = [
		[ 'all', __( 'All at once', 'castle-media-boxes' ) ],
		[ 'button', __( 'Load more', 'castle-media-boxes' ) ],
	];
	let firstLabel = __( 'Items shown first', 'castle-media-boxes' );
	// A grid saved by another edition can have a way of loading that this one lacks: the engine shows the button.
	if ( ! modes.some( ( [ id ] ) => id === mode ) ) {
		mode = 'button';
	}
	let hasStep = mode !== 'all';
	return (
		<Section title={ __( 'Loading', 'castle-media-boxes' ) }>
			<TileGroup
				label={ __( 'How items load', 'castle-media-boxes' ) }
				value={ mode }
				columns={ modes.length > 2 ? modes.length : 2 }
				options={ modes.map( ( [ value, label ] ) => ( { value, label, art: <LoadSketch mode={ value } /> } ) ) }
				onChange={ ( v ) => update( setIn( config, 'options.load.mode', v ) ) }
			/>
			{ mode !== 'all' && (
				<>
					<Range config={ config } update={ update } path="load.initial" label={ firstLabel } min={ 1 } max={ 60 } />
					{ hasStep && <Range config={ config } update={ update } path="load.step" label={ __( 'Items added each time', 'castle-media-boxes' ) } min={ 1 } max={ 60 } /> }
				</>
			) }
			<StyleTab config={ config } update={ update } part="animation-select" />
		</Section>
	);
}

// ---------------------------------------------------------------- Lightbox

export function LightboxTab( { config, update, sample } ) {
	const enabled = opt( config, 'lightbox.enabled' );
	const lb = { ...ENGINE_DEFAULTS.lightbox, ...( config.options?.lightbox || {} ) };
	lb.slideshow = { ...ENGINE_DEFAULTS.lightbox.slideshow, ...( config.options?.lightbox?.slideshow || {} ) };
	const linkMode = config.item.link;
	const check = ( path, label ) => (
		<CheckboxControl { ...common } key={ path } label={ label } checked={ !! opt( config, path ) } onChange={ ( v ) => update( setIn( config, `options.${ path }`, v ) ) } />
	);
	return (
		<Section title={ __( 'Lightbox', 'castle-media-boxes' ) }>
			{ linkMode !== 'lightbox' && <p className="mbwp-help">{ __( 'The lightbox is used when "Clicking the image" is set to "Opens the lightbox" in the Content tab.', 'castle-media-boxes' ) }</p> }
			<Toggle config={ config } update={ update } path="lightbox.enabled" label={ __( 'Use the lightbox', 'castle-media-boxes' ) } />
			{ enabled && (
				<>
					<LightboxSketch lb={ lb } image={ sample?.src } />
					<BaseControl { ...common } id="mbwp-lb-shows" label={ __( 'What it shows', 'castle-media-boxes' ) }>
						<div className="mbwp-checks">
							{ check( 'lightbox.captions', __( 'Captions', 'castle-media-boxes' ) ) }
							{ check( 'lightbox.counter', __( 'Counter (3 / 12)', 'castle-media-boxes' ) ) }
						</div>
					</BaseControl>
					<ToggleGroupControl
						{ ...common }
						__next40pxDefaultSize
						isBlock
						label={ __( 'Change of slide', 'castle-media-boxes' ) }
						value={ opt( config, 'lightbox.transition' ) }
						onChange={ ( v ) => update( setIn( config, 'options.lightbox.transition', v ) ) }
					>
						<ToggleGroupControlOption value="slide" label={ __( 'Slide', 'castle-media-boxes' ) } />
						<ToggleGroupControlOption value="fade" label={ __( 'Fade', 'castle-media-boxes' ) } />
					</ToggleGroupControl>
					<Toggle config={ config } update={ update } path="lightbox.loop" label={ __( 'After the last item, go back to the first', 'castle-media-boxes' ) } />
				</>
			) }
		</Section>
	);
}

// ---------------------------------------------------------------- Advanced (SPEC 8.8)

const CSS_CLASSES = [ '.mb-item', '.mb-media', '.mb-content', '.mb-title', '.mb-text', '.mb-cats', '.mb-meta', '.mb-filters', '.mb-filter', '.mb-load-more' ];

export function AdvancedTab( { config, update } ) {
	const adv = config.advanced || {};
	return (
		<>
			<Section title={ __( 'Class name', 'castle-media-boxes' ) }>
				<TextControl
					{ ...common }
					__next40pxDefaultSize
					label={ __( 'Extra CSS class on the grid', 'castle-media-boxes' ) }
					help={ __( 'To style this grid from your theme or the Additional CSS of WordPress. Separate several with spaces.', 'castle-media-boxes' ) }
					value={ adv.class || '' }
					onChange={ ( v ) => update( setIn( config, 'advanced.class', v ) ) }
				/>
				<p className="mbwp-help">
					{ __( 'Parts you can style:', 'castle-media-boxes' ) }{ ' ' }
					{ CSS_CLASSES.map( ( c, i ) => (
						<span key={ c }>
							{ i > 0 && ' ' }
							<code>{ c }</code>
						</span>
					) ) }
				</p>
			</Section>
		</>
	);
}
