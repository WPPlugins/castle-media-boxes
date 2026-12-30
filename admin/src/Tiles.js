import { useInstanceId } from '@wordpress/compose';
import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

/**
 * Choices shown as pictures (SPEC 8.7): a radio group whose options are small drawings made with the grid's own
 * photos. Native radios, so arrow keys, Tab and screen readers work as for any radio group.
 */
export function TileGroup( { label, help, value, options, onChange, columns = 3, className = '' } ) {
	const id = useInstanceId( TileGroup, 'mbwp-tiles' );
	return (
		<fieldset className={ `mbwp-tiles ${ className }` } aria-describedby={ help ? `${ id }-help` : undefined }>
			<legend className="mbwp-tiles__label">{ label }</legend>
			<div className="mbwp-tiles__grid" style={ { '--cols': columns } }>
				{ options.map( ( o ) => (
					<label key={ o.value } className={ 'mbwp-tile' + ( String( value ) === String( o.value ) ? ' is-checked' : '' ) }>
						<input
							type="radio"
							className="mbwp-tile__input"
							name={ id }
							value={ String( o.value ) }
							checked={ String( value ) === String( o.value ) }
							onChange={ () => onChange( o.value ) }
						/>
						<span className="mbwp-tile__art" aria-hidden="true">{ o.art }</span>
						<span className="mbwp-tile__name">{ o.label }</span>
						{ o.note && <span className="mbwp-tile__note">{ o.note }</span> }
					</label>
				) ) }
			</div>
			{ help && <p className="mbwp-help" id={ `${ id }-help` }>{ help }</p> }
		</fieldset>
	);
}

// Cell patterns per layout. Masonry: row spans of a 3-column wall.
const MASONRY = [ 7, 5, 5, 7, 4, 8 ]; // three columns of 12 rows
const COUNTS = {
	masonry: 6,
	grid: 6,
};

/**
 * A small drawing of a layout, filled with the given photos (or soft tones while there are none). `columns` (grid
 * only, 3 or 4) and `text` (a line of text under each photo, for skins with text below) tell templates apart.
 */
export function LayoutSketch( { layout, images = [], columns = 3, text = false } ) {
	const n = layout === 'grid' ? columns * 2 : COUNTS[ layout ] ?? 6;
	const cells = Array.from( { length: n }, ( _, i ) => {
		const src = images.length ? images[ i % images.length ] : null;
		const style = src ? { backgroundImage: `url("${ src }")` } : { '--tone': i % 3 };
		if ( layout === 'masonry' ) {
			style.gridRowEnd = `span ${ MASONRY[ i ] }`;
		}
		return <span key={ i } className={ 'mbwp-sketch__cell' + ( src ? '' : ' is-blank' ) } style={ style } />;
	} );
	return (
		<span className={ `mbwp-sketch mbwp-sketch--${ layout }${ text ? ' has-text' : '' }` } style={ layout === 'grid' ? { '--cols': columns } : undefined }>
			{ cells }
		</span>
	);
}

/**
 * A photo that plays a hover effect while its tile is hovered or focused. `kind` is 'overlay' or 'image'; the
 * effect names are the engine's (options.hover).
 */
export function HoverSketch( { kind, effect, image, title } ) {
	return (
		<span className={ `mbwp-hover mbwp-hover--${ kind } is-${ effect }` }>
			<span className="mbwp-hover__img" style={ image ? { backgroundImage: `url("${ image }")` } : undefined } />
			{ kind === 'overlay' && effect !== 'none' && (
				<span className="mbwp-hover__veil">
					<span className="mbwp-hover__title">{ title || __( 'Project title', 'castle-media-boxes' ) }</span>
				</span>
			) }
		</span>
	);
}

/** The drawing for a template: its layout, columns and whether its cards have text below the photo. */
export function TemplateSketch( { template, images } ) {
	const o = template.options;
	return <LayoutSketch layout={ o.layout } images={ images } columns={ o.columns >= 4 ? 4 : 3 } text={ [ 'card', 'plain' ].includes( o.skin ) && o.layout === 'grid' } />;
}

/** Light, dark, or following the visitor's device (half and half). */
export function ThemeSketch( { theme, image } ) {
	const card = ( tone ) => (
		<span className={ `mbwp-theme__card is-${ tone }` }>
			<span className="mbwp-theme__img" style={ image ? { backgroundImage: `url("${ image }")` } : undefined } />
			<span className="mbwp-theme__line" />
		</span>
	);
	return (
		<span className={ `mbwp-theme is-${ theme }` }>
			{ theme === 'auto' ? (
				<>
					<span className="mbwp-theme__half is-light">{ card( 'light' ) }</span>
					<span className="mbwp-theme__half is-dark">{ card( 'dark' ) }</span>
				</>
			) : (
				card( theme )
			) }
		</span>
	);
}

/** How the category filter looks: buttons, tabs or a dropdown. */
export function FilterSketch( { ui } ) {
	if ( ui === 'select' ) {
		return (
			<span className="mbwp-fsk is-select">
				<span className="mbwp-fsk__box">
					<i />
					<b />
				</span>
			</span>
		);
	}
	return (
		<span className={ `mbwp-fsk is-${ ui }` }>
			<i className="is-on" />
			<i />
			<i />
		</span>
	);
}

/** How items load, one drawing per way of loading. */
export function LoadSketch( { mode } ) {
	return (
		<span className={ `mbwp-lsk is-${ mode }` }>
			<span className="mbwp-lsk__cells">
				{ Array.from( { length: mode === 'all' ? 9 : 6 }, ( _, i ) => (
					<i key={ i } />
				) ) }
			</span>
			{ mode === 'button' && <span className="mbwp-lsk__button" /> }
		</span>
	);
}

/**
 * Of the grid's photos, the one an effect reads best on: mid-to-dark and varied, not a white wall. Measured once
 * on an 8×8 canvas; falls back to the first photo when a photo cannot be read.
 */
export function useReadableImage( images = [] ) {
	const key = ( images || [] ).join( '|' );
	const [ best, setBest ] = useState( '' );
	useEffect( () => {
		let live = true;
		const list = ( images || [] ).slice( 0, 6 );
		if ( ! list.length ) {
			setBest( '' );
			return;
		}
		const score = ( src ) =>
			new Promise( ( resolve ) => {
				const img = new window.Image();
				img.crossOrigin = 'anonymous';
				img.onload = () => {
					try {
						const c = document.createElement( 'canvas' );
						c.width = c.height = 8;
						const ctx = c.getContext( '2d' );
						ctx.drawImage( img, 0, 0, 8, 8 );
						const px = ctx.getImageData( 0, 0, 8, 8 ).data;
						const lum = [];
						for ( let i = 0; i < px.length; i += 4 ) {
							lum.push( ( 0.2126 * px[ i ] + 0.7152 * px[ i + 1 ] + 0.0722 * px[ i + 2 ] ) / 255 );
						}
						const mean = lum.reduce( ( a, b ) => a + b, 0 ) / lum.length;
						const spread = Math.sqrt( lum.reduce( ( a, b ) => a + ( b - mean ) ** 2, 0 ) / lum.length );
						resolve( spread - Math.abs( mean - 0.42 ) ); // varied and not too bright
					} catch ( e ) {
						resolve( -1 );
					}
				};
				img.onerror = () => resolve( -1 );
				img.src = src;
			} );
		Promise.all( list.map( score ) ).then( ( scores ) => {
			if ( live ) {
				setBest( list[ scores.indexOf( Math.max( ...scores ) ) ] );
			}
		} );
		return () => {
			live = false;
		};
	}, [ key ] ); // eslint-disable-line react-hooks/exhaustive-deps
	return best;
}
