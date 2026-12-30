import {
	BaseControl,
	Button,
	ColorIndicator,
	ColorPalette,
	Dashicon,
	Dropdown,
	RangeControl,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { CARD_STYLES, withStyle } from './cardStyles';
import { DEFAULT_CONFIG, getIn, setIn } from './config';
import Fold from './Fold';
import { StyleTab } from './Settings';

const common = { __nextHasNoMarginBottom: true };

const PART_LABELS = {
	category: __( 'Categories', 'castle-media-boxes' ),
	title: __( 'Title', 'castle-media-boxes' ),
	text: __( 'Text', 'castle-media-boxes' ),
	meta: __( 'Date and author', 'castle-media-boxes' ),
	button: __( 'Button', 'castle-media-boxes' ),
};

// What some settings are called: the paid editions also have products and badges.
const TEXTS = {
	accent: __( 'Active filter and buttons.', 'castle-media-boxes' ),
	termLabels: __( 'Give a category a color on its edit screen (Posts › Categories).', 'castle-media-boxes' ),
	termAccent: __( 'The button of each card takes the color of its first colored category.', 'castle-media-boxes' ),
	parts: __( 'Labels and button', 'castle-media-boxes' ),
	metaZone: __( 'Date and author on the image', 'castle-media-boxes' ),
	button: __( 'Links to the post. In a media grid, to the link set for each image.', 'castle-media-boxes' ),
};

const SWATCHES = [
	{ name: __( 'Ink', 'castle-media-boxes' ), color: '#16181d' },
	{ name: __( 'White', 'castle-media-boxes' ), color: '#ffffff' },
	{ name: __( 'Stone', 'castle-media-boxes' ), color: '#f4f1ec' },
	{ name: __( 'Slate', 'castle-media-boxes' ), color: '#475467' },
	{ name: __( 'Rust', 'castle-media-boxes' ), color: '#c2410c' },
	{ name: __( 'Forest', 'castle-media-boxes' ), color: '#166534' },
	{ name: __( 'Navy', 'castle-media-boxes' ), color: '#1e3a8a' },
	{ name: __( 'Plum', 'castle-media-boxes' ), color: '#7e22ce' },
];

function Section( { title, children } ) {
	return (
		<fieldset className="mbwp-section">
			<legend className="mbwp-section__title">{ title }</legend>
			<div className="mbwp-section__body">{ children }</div>
		</fieldset>
	);
}

/** A card style in the gallery; `state` is 'current', 'base' (what a custom card started from) or ''. */
function StyleButton( { style, state, sample, onClick } ) {
	return (
		<button type="button" className={ 'mbwp-style' + ( state === 'base' ? ' is-base' : '' ) } aria-pressed={ state === 'current' } onClick={ onClick }>
			<StyleThumb style={ style } sample={ sample } />
			<span className="mbwp-style__name">{ style.name }</span>
			{ state === 'base' && <span className="mbwp-style__tag">{ __( 'Base', 'castle-media-boxes' ) }</span> }
		</button>
	);
}

export function CardTab( { config, update, sources, sample } ) {
	const design = { ...DEFAULT_CONFIG.design, ...( config.design || {} ) };
	const setDesign = ( path, value ) => update( setIn( config, `design.${ path }`, value ) );
	const tokens = design.tokens || {};
	const setToken = ( key, value ) => update( setIn( config, `design.tokens.${ key }`, value === '' || value === null ? undefined : value ) );
	const tok = ( key, fallback ) => getIn( tokens, key, fallback );

	const [ mode, setMode ] = useState( '' ); // 'custom' once "Custom" is chosen, 'style' once a style is
	const apply = ( style, key ) => {
		setMode( 'style' );
		update( withStyle( config, style, key ), { announce: sprintf( __( 'Card style "%s" applied.', 'castle-media-boxes' ), style.name ) } );
	};

	const skin = config.options?.skin ?? 'card';
	const hasOverlay = [ 'overlay', 'hover', 'caption' ].includes( skin ) || ( config.options?.hover?.overlay ?? 'fade' ) !== 'none';

	// The style the card matches right now, so its button shows as chosen.
	const signature = ( skin, hover, d ) => JSON.stringify( [ skin, hover, d.order, d.align, d.tokens ] );
	const current = signature( config.options?.skin ?? 'card', config.options?.hover ?? {}, design );
	const isCurrent = ( style ) => signature( style.skin, style.hover, style.design ) === current;

	// Which style the card is: one of them as it is, or "Custom" (its own settings, maybe based on one of them).
	// The settings a style sets (item style, colors, shape, text, hover) only show for a custom card.
	const styles = [
		...CARD_STYLES.map( ( s ) => ( { ...s, key: s.id } ) ),
	];
	const matched = styles.find( isCurrent );
	const custom = mode === 'custom' || ! matched;
	const base = matched || styles.find( ( s ) => s.key === design.style );
	const stateOf = ( key ) => ( custom ? ( base?.key === key ? 'base' : '' ) : matched?.key === key ? 'current' : '' );
	const goCustom = () => {
		setMode( 'custom' );
		if ( matched && design.style !== matched.key ) {
			update( setIn( config, 'design.style', matched.key ) );
		}
	};

	// Parts the card will not print, so the order list can say so.
	const fields = config.item?.fields || [];
	const shown = {
		category: fields.includes( 'category' ) && design.zones?.category !== 'media',
		title: fields.includes( 'title' ),
		text: fields.includes( 'text' ),
		meta: [
			'date',
			'author',
		].some( ( f ) => fields.includes( f ) ) && design.zones?.meta !== 'media',
		button: !! design.button?.show,
	};

	const move = ( i, dir ) => {
		const order = [ ...design.order ];
		const j = i + dir;
		if ( j < 0 || j >= order.length ) {
			return;
		}
		[ order[ i ], order[ j ] ] = [ order[ j ], order[ i ] ];
		update( setIn( config, 'design.order', order ) );
	};

	// One compact row per colour; the palette (with a custom colour picker) opens in a popover.
	const color = ( key, label, help ) => (
		<Dropdown
			className="mbwp-color"
			popoverProps={ { placement: 'left-start', offset: 36 } }
			renderToggle={ ( { isOpen, onToggle } ) => (
				<Button className="mbwp-color__toggle" onClick={ onToggle } aria-expanded={ isOpen }>
					<ColorIndicator colorValue={ tok( key ) } className={ tok( key ) ? undefined : 'is-empty' } />
					<span className="mbwp-color__label">
						{ label }
						{ help && <span className="mbwp-color__help">{ help }</span> }
					</span>
					<span className="mbwp-color__value">{ tok( key ) || __( 'Default', 'castle-media-boxes' ) }</span>
				</Button>
			) }
			renderContent={ () => (
				<div className="mbwp-color__popover">
					<ColorPalette colors={ SWATCHES } value={ tok( key ) } onChange={ ( v ) => setToken( key, v ) } clearable enableAlpha={ false } />
				</div>
			) }
		/>
	);

	// What the button says when it has no text of its own.
	let buttonHint = __( 'View', 'castle-media-boxes' );

	return (
		<>
			<Section title={ __( 'Card styles', 'castle-media-boxes' ) }>
				<div className="mbwp-styles" role="group" aria-label={ __( 'Card styles', 'castle-media-boxes' ) }>
					{ CARD_STYLES.map( ( s ) => (
						<StyleButton key={ s.id } style={ s } state={ stateOf( s.id ) } sample={ sample } onClick={ () => apply( s, s.id ) } />
					) ) }
					<button type="button" className="mbwp-style mbwp-style--custom" aria-pressed={ custom } onClick={ goCustom }>
						<span className="mbwp-style__custom-art" aria-hidden="true">
							<Dashicon icon="admin-settings" />
						</span>
						<span className="mbwp-style__name">{ __( 'Custom', 'castle-media-boxes' ) }</span>
					</button>
				</div>
				{ ! custom && <p className="mbwp-help">{ __( 'A style sets the item look, hover effects, colors and shape. Choose "Custom" to change them one by one.', 'castle-media-boxes' ) }</p> }
				{ custom && (
					<div className="mbwp-style-state" role="status">
						<p>
							{ ! base && __( 'Custom card with its own settings. Change them below, or pick a style above.', 'castle-media-boxes' ) }
							{ base && matched && sprintf( __( 'Custom card, starting from “%s”. Change anything below.', 'castle-media-boxes' ), base.name ) }
							{ base && ! matched && sprintf( __( 'Custom card, based on “%s” with your changes.', 'castle-media-boxes' ), base.name ) }
						</p>
						{ base && ! matched && (
							<Button variant="secondary" size="compact" onClick={ () => apply( base, base.key ) }>
								{ sprintf( __( 'Go back to “%s”', 'castle-media-boxes' ), base.name ) }
							</Button>
						) }
					</div>
				) }
			</Section>

			{ custom && (
				<div className="mbwp-custom">
					<StyleTab config={ config } update={ update } sources={ sources } sample={ sample } Thumb={ StyleThumb } part="skin" />

					<Fold id="colors" title={ __( 'Colors', 'castle-media-boxes' ) }>
						{ color( 'accent', __( 'Accent', 'castle-media-boxes' ), TEXTS.accent ) }
						{ color( 'surface', __( 'Card background', 'castle-media-boxes' ) ) }
						{ color( 'text', __( 'Text', 'castle-media-boxes' ) ) }
						{ color( 'textMuted', __( 'Secondary text', 'castle-media-boxes' ) ) }
						{ hasOverlay && color( 'overlay', __( 'Overlay on the image', 'castle-media-boxes' ) ) }
						{ hasOverlay && (
							<RangeControl { ...common } __next40pxDefaultSize label={ __( 'Overlay strength (%)', 'castle-media-boxes' ) } min={ 0 } max={ 100 } value={ tok( 'overlayOpacity', 56 ) } onChange={ ( v ) => setToken( 'overlayOpacity', v ) } allowReset resetFallbackValue={ undefined } />
						) }
						<p className="mbwp-help">{ __( 'Empty colors follow the light or dark theme.', 'castle-media-boxes' ) }</p>
						{ config.source.type !== 'media' && (
							<div className="mbwp-term-colors">
								<ToggleControl
									{ ...common }
									label={ __( 'Category colors on labels and filters', 'castle-media-boxes' ) }
									help={ TEXTS.termLabels }
									checked={ design.termColors?.labels !== false }
									onChange={ ( v ) => setDesign( 'termColors.labels', v ) }
								/>
								<ToggleControl
									{ ...common }
									label={ __( 'Category color as the card accent', 'castle-media-boxes' ) }
									help={ TEXTS.termAccent }
									checked={ !! design.termColors?.accent }
									onChange={ ( v ) => setDesign( 'termColors.accent', v ) }
								/>
							</div>
						) }
					</Fold>

					<Fold id="shape" title={ __( 'Shape', 'castle-media-boxes' ) }>
						<RangeControl { ...common } __next40pxDefaultSize label={ __( 'Corner radius (px)', 'castle-media-boxes' ) } min={ 0 } max={ 40 } value={ tok( 'radius', 14 ) } onChange={ ( v ) => setToken( 'radius', v ) } allowReset resetFallbackValue={ undefined } />
						<SelectControl
							{ ...common }
							__next40pxDefaultSize
							label={ __( 'Shadow', 'castle-media-boxes' ) }
							value={ tok( 'shadow', 'soft' ) }
							options={ [
								{ value: 'none', label: __( 'None', 'castle-media-boxes' ) },
								{ value: 'soft', label: __( 'Soft', 'castle-media-boxes' ) },
								{ value: 'strong', label: __( 'Strong', 'castle-media-boxes' ) },
							] }
							onChange={ ( v ) => setToken( 'shadow', v ) }
						/>
						<RangeControl { ...common } __next40pxDefaultSize label={ __( 'Space inside the card (px)', 'castle-media-boxes' ) } min={ 0 } max={ 40 } value={ tok( 'contentPad', 16 ) } onChange={ ( v ) => setToken( 'contentPad', v ) } allowReset resetFallbackValue={ undefined } />
					</Fold>

					<Fold id="text" title={ __( 'Text and order', 'castle-media-boxes' ) }>
						<RangeControl { ...common } __next40pxDefaultSize label={ __( 'Title size (px)', 'castle-media-boxes' ) } min={ 12 } max={ 40 } value={ tok( 'titleSize', 17 ) } onChange={ ( v ) => setToken( 'titleSize', v ) } allowReset resetFallbackValue={ undefined } />
						<SelectControl
							{ ...common }
							__next40pxDefaultSize
							label={ __( 'Title weight', 'castle-media-boxes' ) }
							value={ String( tok( 'titleWeight', 600 ) ) }
							options={ [
								{ value: '400', label: __( 'Regular', 'castle-media-boxes' ) },
								{ value: '500', label: __( 'Medium', 'castle-media-boxes' ) },
								{ value: '600', label: __( 'Semibold', 'castle-media-boxes' ) },
								{ value: '700', label: __( 'Bold', 'castle-media-boxes' ) },
							] }
							onChange={ ( v ) => setToken( 'titleWeight', Number( v ) ) }
						/>
						<ToggleControl { ...common } label={ __( 'Categories in capitals', 'castle-media-boxes' ) } checked={ !! tok( 'labelsCaps', false ) } onChange={ ( v ) => setToken( 'labelsCaps', v || undefined ) } />
						<SelectControl
							{ ...common }
							__next40pxDefaultSize
							label={ __( 'Alignment', 'castle-media-boxes' ) }
							value={ design.align }
							options={ [
								{ value: 'start', label: __( 'Left', 'castle-media-boxes' ) },
								{ value: 'center', label: __( 'Center', 'castle-media-boxes' ) },
							] }
							onChange={ ( v ) => update( setIn( config, 'design.align', v ) ) }
						/>
						<BaseControl { ...common } id="mbwp-order" label={ __( 'Order inside the card', 'castle-media-boxes' ) } help={ __( 'Parts marked "not shown" are off in the Content tab, placed on the image, or (the button) turned off below.', 'castle-media-boxes' ) }>
							<ol className="mbwp-order">
								{ design.order.map( ( part, i ) => (
									<li key={ part } className={ shown[ part ] ? undefined : 'is-hidden' }>
										<span>
											{ PART_LABELS[ part ] }
											{ ! shown[ part ] && <em className="mbwp-order__off">{ __( 'not shown', 'castle-media-boxes' ) }</em> }
										</span>
										<Button icon="arrow-up-alt2" size="small" label={ sprintf( __( 'Move %s up', 'castle-media-boxes' ), PART_LABELS[ part ] ) } disabled={ i === 0 } onClick={ () => move( i, -1 ) } />
										<Button icon="arrow-down-alt2" size="small" label={ sprintf( __( 'Move %s down', 'castle-media-boxes' ), PART_LABELS[ part ] ) } disabled={ i === design.order.length - 1 } onClick={ () => move( i, 1 ) } />
									</li>
								) ) }
							</ol>
						</BaseControl>
					</Fold>

					<StyleTab config={ config } update={ update } sources={ sources } sample={ sample } Thumb={ StyleThumb } part="hover" />

				</div>
			) }

			<div className="mbwp-group-head">
				<h3>{ TEXTS.parts }</h3>
				<p className="mbwp-help">{ __( 'These stay as they are when you change the card style.', 'castle-media-boxes' ) }</p>
			</div>

			<Fold id="zones" title={ __( 'On the image', 'castle-media-boxes' ) }>
				<p className="mbwp-help">{ __( 'Show a part as small labels on the image instead of in the text.', 'castle-media-boxes' ) }</p>
				<ToggleControl
					{ ...common }
					label={ __( 'Categories on the image', 'castle-media-boxes' ) }
					checked={ design.zones?.category === 'media' }
					onChange={ ( v ) => setDesign( 'zones.category', v ? 'media' : 'content' ) }
				/>
				<ToggleControl
					{ ...common }
					label={ TEXTS.metaZone }
					checked={ design.zones?.meta === 'media' }
					onChange={ ( v ) => setDesign( 'zones.meta', v ? 'media' : 'content' ) }
				/>
			</Fold>

			<Fold id="button" title={ __( 'Button', 'castle-media-boxes' ) }>
				<ToggleControl
					{ ...common }
					label={ __( 'Show a button', 'castle-media-boxes' ) }
					help={ TEXTS.button }
					checked={ !! design.button?.show }
					onChange={ ( v ) => setDesign( 'button.show', v ) }
				/>
				{ design.button?.show && (
					<TextControl
						{ ...common }
						__next40pxDefaultSize
						label={ __( 'Button text', 'castle-media-boxes' ) }
						placeholder={ buttonHint }
						value={ design.button?.label || '' }
						onChange={ ( v ) => setDesign( 'button.label', v ) }
					/>
				) }
			</Fold>

		</>
	);
}

/**
 * A small drawing of a card style with the grid's first photo and title (SPEC 8.4). It follows the style's skin
 * (text below, on a band, over the image) and its tokens: radius, shadow, colors, title weight, alignment.
 */
function StyleThumb( { style, sample } ) {
	const t = style.design.tokens || {};
	const over = [ 'overlay', 'hover', 'caption' ].includes( style.skin );
	const vars = {
		'--r': `${ Math.round( ( t.radius ?? 14 ) / 2 ) }px`,
		'--surface': t.surface || ( style.skin === 'card' ? '#ffffff' : 'transparent' ),
		'--ink': t.text || '#1e1e1e',
		'--accent': t.accent || '#1e1e1e',
		'--veil': t.overlay || '#000000',
		'--veil-alpha': ( t.overlayOpacity ?? 56 ) / 100,
		'--weight': t.titleWeight || 600,
	};
	const title = sample?.title || __( 'Project title', 'castle-media-boxes' );
	const label = sample?.label || __( 'Category', 'castle-media-boxes' );
	const cats = <span className={ 'mbwp-thumb__label' + ( t.labelsCaps ? ' is-caps' : '' ) }>{ label }</span>;
	return (
		<span
			className={ `mbwp-thumb mbwp-thumb--${ style.skin } is-${ style.design.align }${ t.shadow && t.shadow !== 'none' ? ' has-shadow' : '' }` }
			style={ vars }
			aria-hidden="true"
		>
			<span className="mbwp-thumb__media">
				{ sample?.src ? <img src={ sample.src } alt="" /> : <span className="mbwp-thumb__blank" /> }
				{ over && (
					<span className="mbwp-thumb__over">
						{ style.skin !== 'caption' && cats }
						<span className="mbwp-thumb__title">{ title }</span>
					</span>
				) }
			</span>
			{ ! over && style.skin !== 'image' && (
				<span className="mbwp-thumb__body">
					{ cats }
					<span className="mbwp-thumb__title">{ title }</span>
				</span>
			) }
		</span>
	);
}
