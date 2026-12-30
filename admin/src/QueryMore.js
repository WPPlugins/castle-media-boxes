import apiFetch from '@wordpress/api-fetch';
import { Button, FormTokenField } from '@wordpress/components';
import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { addQueryArgs } from '@wordpress/url';
import Fold from './Fold';
import { setIn } from './config';

const common = { __nextHasNoMarginBottom: true, __next40pxDefaultSize: true };

/**
 * The extra query settings of a grid that shows posts (SPEC 4.1): authors, picked entries and an image for entries
 * without one. Folded, so the Content tab stays short.
 */
export default function QueryMore( { config, update, sources } ) {
	const source = config.source;
	const set = ( path, value ) => update( setIn( config, `source.${ path }`, value ) );
	const authors = sources?.authors || [];
	let postType = source.postType || 'post';

	return (
		<Fold id="query-more" title={ __( 'More ways to choose entries', 'castle-media-boxes' ) }>
			{ authors.length > 1 && (
				<FormTokenField
					{ ...common }
					label={ __( 'Only by these authors', 'castle-media-boxes' ) }
					value={ ( source.authors || [] ).map( ( id ) => authors.find( ( a ) => a.id === id )?.name ).filter( Boolean ) }
					suggestions={ authors.map( ( a ) => a.name ) }
					onChange={ ( names ) => set( 'authors', names.map( ( n ) => authors.find( ( a ) => a.name === ( n.value ?? n ) )?.id ).filter( Boolean ) ) }
					__experimentalExpandOnFocus
				/>
			) }

			<PickEntries postType={ postType } value={ source.include || [] } onChange={ ( ids ) => {
				let next = setIn( config, 'source.include', ids );
				if ( ! ids.length && source.orderby === 'include' ) {
					next = setIn( next, 'source.orderby', 'date' );
				}
				update( next );
			} } />

			<FallbackImage value={ source.fallback || 0 } onChange={ ( id ) => set( 'fallback', id ) } />
		</Fold>
	);
}

// Picked entries: search by title (core search route), shown as "Title (#id)" tokens in the chosen order.
function PickEntries( { postType, value, onChange } ) {
	const [ titles, setTitles ] = useState( {} );
	const [ found, setFound ] = useState( [] );
	const timer = useRef();

	// Titles of entries saved earlier.
	useEffect( () => {
		const missing = value.filter( ( id ) => ! titles[ id ] );
		if ( ! missing.length ) {
			return;
		}
		apiFetch( { path: addQueryArgs( '/wp/v2/search', { include: missing.join( ',' ), type: 'post', subtype: postType, per_page: missing.length } ) } )
			.then( ( list ) => setTitles( ( t ) => ( { ...t, ...Object.fromEntries( list.map( ( r ) => [ r.id, r.title ] ) ) } ) ) )
			.catch( () => {} );
	}, [ value.join( ',' ), postType ] ); // eslint-disable-line react-hooks/exhaustive-deps

	const label = ( id ) => `${ titles[ id ] || __( 'Entry', 'castle-media-boxes' ) } (#${ id })`;
	const idOf = ( text ) => Number( /\(#(\d+)\)$/.exec( text )?.[ 1 ] ) || 0;

	const search = ( text ) => {
		clearTimeout( timer.current );
		if ( text.trim().length < 2 ) {
			return;
		}
		timer.current = setTimeout( () => {
			apiFetch( { path: addQueryArgs( '/wp/v2/search', { search: text, type: 'post', subtype: postType, per_page: 20 } ) } )
				.then( ( list ) => {
					setTitles( ( t ) => ( { ...t, ...Object.fromEntries( list.map( ( r ) => [ r.id, r.title ] ) ) } ) );
					setFound( list.map( ( r ) => `${ r.title } (#${ r.id })` ) );
				} )
				.catch( () => setFound( [] ) );
		}, 250 );
	};

	return (
		<FormTokenField
			{ ...common }
			label={ __( 'Only these entries', 'castle-media-boxes' ) }
			value={ value.map( label ) }
			suggestions={ found }
			onInputChange={ search }
			onChange={ ( tokens ) => onChange( [ ...new Set( tokens.map( ( t ) => idOf( t.value ?? t ) ).filter( Boolean ) ) ] ) }
			__experimentalShowHowTo={ false }
			placeholder={ __( 'Type a title to search', 'castle-media-boxes' ) }
		/>
	);
}

// The image for entries without a featured image. Without one, those entries are left out.
function FallbackImage( { value, onChange } ) {
	const [ url, setUrl ] = useState( '' );
	useEffect( () => {
		if ( ! value || ! window.wp?.media ) {
			setUrl( '' );
			return;
		}
		const att = window.wp.media.attachment( value );
		att.fetch().then( () => setUrl( att.get( 'sizes' )?.thumbnail?.url || att.get( 'url' ) ) );
	}, [ value ] );

	const pick = () => {
		const frame = window.wp.media( {
			title: __( 'Image for entries without one', 'castle-media-boxes' ),
			button: { text: __( 'Use this image', 'castle-media-boxes' ) },
			library: { type: 'image' },
			multiple: false,
		} );
		frame.on( 'select', () => onChange( frame.state().get( 'selection' ).first().id ) );
		frame.open();
	};

	return (
		<div className="mbwp-fallback">
			<span className="mbwp-rules__label">{ __( 'Entries without a featured image', 'castle-media-boxes' ) }</span>
			{ value ? (
				<div className="mbwp-fallback__row">
					{ url ? <img src={ url } alt="" /> : <span className="mbwp-media__ph" /> }
					<p className="mbwp-help">{ __( 'Shown with this image.', 'castle-media-boxes' ) }</p>
					<Button variant="secondary" size="compact" onClick={ pick }>{ __( 'Change', 'castle-media-boxes' ) }</Button>
					<Button variant="tertiary" size="compact" isDestructive onClick={ () => onChange( 0 ) }>{ __( 'Remove', 'castle-media-boxes' ) }</Button>
				</div>
			) : (
				<>
					<p className="mbwp-help">{ __( 'Left out of the grid. Choose an image to show them with it instead.', 'castle-media-boxes' ) }</p>
					<Button variant="secondary" size="compact" onClick={ pick }>{ __( 'Choose an image', 'castle-media-boxes' ) }</Button>
				</>
			) }
		</div>
	);
}
