import apiFetch from '@wordpress/api-fetch';
import { Button, Notice } from '@wordpress/components';
import { useMemo, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { go } from './App';
import { EXAMPLES, KINDS, exampleConfig } from './exampleList';
import Preview from './Preview';

const ART = window.mbwpAdmin?.examplesUrl || '';

/**
 * "Start from an example" (SPEC 14): the examples on the left, filtered by kind; the chosen one live on the right,
 * drawn with the illustrations from the plugin folder. Nothing is added to the site until "Create this grid".
 */
export default function ExampleGallery() {
	let list = EXAMPLES;
	const [ kind, setKind ] = useState( '' );
	const [ id, setId ] = useState( list[ 0 ].id );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( '' );
	const main = useRef( null );
	// One column (narrow screens): the chosen example's preview is below the list, so go there.
	const pick = ( next ) => {
		setId( next );
		if ( window.matchMedia( '(max-width: 960px)' ).matches ) {
			main.current?.scrollIntoView( { behavior: 'smooth', block: 'start' } );
		}
	};

	const shown = list.filter( ( e ) => ! kind || e.kinds.includes( kind ) );
	const chosen = list.find( ( e ) => e.id === id ) || list[ 0 ];
	const config = useMemo( () => exampleConfig( chosen ), [ chosen ] );
	const kinds = KINDS.filter( ( k ) => list.some( ( e ) => e.kinds.includes( k.id ) ) );
	// How many more examples Media Boxes Pro has.
	let more = 10;

	const create = async () => {
		setBusy( true );
		setError( '' );
		try {
			const res = await apiFetch( { path: '/mediaboxes/v1/examples', method: 'POST', data: { name: chosen.name, config, pictures: chosen.pictures } } );
			go( res.grid );
		} catch ( e ) {
			setError( e.message );
			setBusy( false );
		}
	};

	return (
		<div className="mbwp-gallery">
			<div className="mbwp-gallery__side">
				<div className="mbwp-gallery__kinds" role="group" aria-label={ __( 'Show examples of', 'castle-media-boxes' ) }>
					{ [ { id: '', label: __( 'All', 'castle-media-boxes' ) }, ...kinds ].map( ( k ) => (
						<button key={ k.id || 'all' } type="button" className="mbwp-term-chip" aria-pressed={ kind === k.id } onClick={ () => setKind( k.id ) }>
							{ k.label }
						</button>
					) ) }
				</div>
				<ul className="mbwp-gallery__list" aria-label={ __( 'Examples', 'castle-media-boxes' ) }>
					{ shown.map( ( e ) => (
						<li key={ e.id }>
							<button type="button" className="mbwp-example" aria-pressed={ e.id === chosen.id } onClick={ () => pick( e.id ) }>
								<span className="mbwp-example__art" aria-hidden="true">
									{ e.pictures.slice( 0, 4 ).map( ( p ) => (
										<img key={ p } src={ `${ ART }${ p }.jpg` } alt="" loading="lazy" />
									) ) }
								</span>
								<span className="mbwp-example__text">
									<span className="mbwp-example__name">{ e.name }</span>
									<span className="mbwp-example__about">{ e.about }</span>
								</span>
							</button>
						</li>
					) ) }
				</ul>
				{ more > 0 && (
					<p className="mbwp-help">
						{ sprintf(
							/* translators: %d: number of examples that need Media Boxes Pro */
							__( 'Media Boxes Pro adds %d more: justified rows, carousels, mosaics, endless scroll, search and the full lightbox.', 'castle-media-boxes' ),
							more
						) }
					</p>
				) }
			</div>
			<div className="mbwp-gallery__main" ref={ main }>
				<div className="mbwp-gallery__head">
					<div>
						<h2>{ chosen.name }</h2>
						<p>{ chosen.about }</p>
					</div>
					<Button variant="primary" __next40pxDefaultSize isBusy={ busy } disabled={ busy } onClick={ create }>
						{ busy ? __( 'Creating…', 'castle-media-boxes' ) : __( 'Create this grid', 'castle-media-boxes' ) }
					</Button>
				</div>
				{ error && (
					<Notice status="error" onRemove={ () => setError( '' ) }>
						{ error }
					</Notice>
				) }
				<Preview config={ config } pictures={ chosen.pictures } />
				<p className="mbwp-help">
					{ __( 'Creating it copies its pictures to your media library and opens the grid in the editor, where you can change anything or swap in your own pictures. "Remove examples" in the grid list takes them all out again.', 'castle-media-boxes' ) }
				</p>
			</div>
		</div>
	);
}
