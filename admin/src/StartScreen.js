import apiFetch from '@wordpress/api-fetch';
import { Button, Dashicon } from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { addQueryArgs } from '@wordpress/url';
import { styleOf, withStyle } from './cardStyles';
import { DEFAULT_CONFIG } from './config';
import { TEMPLATES } from './templates';
import ExampleGallery from './ExampleGallery';
import { LayoutSketch, TemplateSketch, TileGroup } from './Tiles';

// The template each source starts on.
const FIRST = {
	media: 'portfolio',
	posts: 'blog',
};

/** A new grid's config: the source with its defaults, then the template (as LayoutTab applies one). */
export function startConfig( type, templateId ) {
	let source = type === 'media' ? { type, ids: [], overrides: {} } : { type, postType: 'post', taxonomy: 'category', terms: [], orderby: 'date', order: 'DESC', limit: 50 };
	const t = TEMPLATES.find( ( x ) => x.id === templateId );
	const options = t ? { ...t.options } : { ...DEFAULT_CONFIG.options };
	const config = {
		...DEFAULT_CONFIG,
		source,
		options,
		item: t ? { ...DEFAULT_CONFIG.item, ...t.item } : DEFAULT_CONFIG.item,
	};
	return styleOf( t ) ? withStyle( config, styleOf( t ) ) : config;
}

/**
 * The first step of a new grid (SPEC 8.7): what it shows, then a look, drawn with photos from the media library.
 * Everything here can be changed later in the editor.
 */
export default function StartScreen( {
	onStart,
	onBack,
} ) {
	// "Start from an example" opens first when the grid list's "Examples" button sent the user here.
	const [ mode, setMode ] = useState( () => ( new URLSearchParams( window.location.search ).get( 'start' ) === 'examples' ? 'examples' : 'blank' ) );
	const [ type, setType ] = useState( 'media' );
	const [ template, setTemplate ] = useState( FIRST.media );
	const [ images, setImages ] = useState( [] );

	useEffect( () => {
		apiFetch( { path: addQueryArgs( '/wp/v2/media', { media_type: 'image', per_page: 10, _fields: 'source_url,media_details' } ) } )
			.then( ( list ) =>
				setImages(
					list
						.map( ( m ) => m.media_details?.sizes?.medium?.source_url || m.source_url )
						.filter( ( src ) => src && ! /placeholder/i.test( src ) ) // a shop's "no image" picture
						.slice( 0, 6 )
				)
			)
			.catch( () => {} );
	}, [] );

	let postsLabel = __( 'Blog posts', 'castle-media-boxes' );
	const types = [
		{ value: 'media', label: __( 'Images and videos', 'castle-media-boxes' ), note: __( 'Pick them from the media library', 'castle-media-boxes' ), icon: 'format-gallery' },
		{ value: 'posts', label: postsLabel, note: __( 'Newest first, filtered by category', 'castle-media-boxes' ), icon: 'admin-post' },
	];
	let templates = TEMPLATES;
	const chooseType = ( v ) => {
		setType( v );
		if ( templates.some( ( t ) => t.id === FIRST[ v ] ) ) {
			setTemplate( FIRST[ v ] );
		}
	};

	return (
		<div className={ 'mbwp-start is-' + mode }>
			<header className="mbwp-start__head">
				<Button variant="tertiary" icon="arrow-left-alt2" onClick={ onBack }>
					{ __( 'All grids', 'castle-media-boxes' ) }
				</Button>
				<h1>{ __( 'Create a grid', 'castle-media-boxes' ) }</h1>
				<div className="mbwp-start__mode" role="group" aria-label={ __( 'How to start', 'castle-media-boxes' ) }>
					<Button size="compact" isPressed={ mode === 'blank' } onClick={ () => setMode( 'blank' ) }>
						{ __( 'With your content', 'castle-media-boxes' ) }
					</Button>
					<Button size="compact" isPressed={ mode === 'examples' } onClick={ () => setMode( 'examples' ) }>
						{ __( 'From an example', 'castle-media-boxes' ) }
					</Button>
				</div>
			</header>

			{ mode === 'examples' && <ExampleGallery /> }
			{ mode === 'blank' && (
			<div className="mbwp-start__body">
				<TileGroup
					className="mbwp-start__types"
					label={ __( 'What will it show?', 'castle-media-boxes' ) }
					value={ type }
					columns={ types.length }
					options={ types.map( ( t ) => ( { ...t, art: <Dashicon icon={ t.icon } /> } ) ) }
					onChange={ chooseType }
				/>
				<TileGroup
					className="mbwp-start__looks"
					label={ __( 'Choose a look', 'castle-media-boxes' ) }
					value={ template }
					columns={ 4 }
					options={ [
						...templates.map( ( t ) => ( { value: t.id, label: t.label, art: <TemplateSketch template={ t } images={ images } /> } ) ),
						{ value: '', label: __( 'Blank', 'castle-media-boxes' ), note: __( 'Masonry with the default settings', 'castle-media-boxes' ), art: <LayoutSketch layout="masonry" /> },
					] }
					onChange={ setTemplate }
					help={ __( 'You can change the layout, the card and everything else in the editor.', 'castle-media-boxes' ) }
				/>
				<div className="mbwp-start__go">
					<Button variant="primary" __next40pxDefaultSize onClick={ () => onStart( startConfig( type, template ) ) }>
						{ __( 'Create grid', 'castle-media-boxes' ) }
					</Button>
				</div>
			</div>
			) }
		</div>
	);
}
