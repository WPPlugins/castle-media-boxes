import apiFetch from '@wordpress/api-fetch';
import { Button, Dashicon, Notice } from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { go } from './App';

const ART = window.mbwpAdmin?.examplesUrl || '';
const PEEK = [ 'arcade', 'dawn-range', 'vases', 'lighthouse' ];

/** The examples' state, shared by the places the grid list shows them. */
export function useExamples( onChange ) {
	const [ status, setStatus ] = useState( null );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( '' );

	useEffect( () => {
		apiFetch( { path: '/mediaboxes/v1/examples' } ).then( setStatus ).catch( () => {} );
	}, [] );

	const remove = async () => {
		setBusy( true );
		setError( '' );
		try {
			setStatus( await apiFetch( { path: '/mediaboxes/v1/examples', method: 'DELETE' } ) );
			onChange?.();
		} catch ( e ) {
			setError( e.message );
		}
		setBusy( false );
	};
	return { status, busy, error, setError, remove };
}

const browse = () => go( 'new', 'examples' );

/**
 * Example grids in the grid list (SPEC 14). `place`: 'empty' (the offer in the empty list, with four pictures),
 * 'tools' (the "Examples" button in the top bar) or 'top' (once examples are in: how many, and "Remove examples").
 */
export default function Examples( { examples, place } ) {
	const { status, busy, error, setError, remove } = examples;
	let count = 10;

	if ( place === 'tools' ) {
		return (
			<Button variant="secondary" icon="images-alt2" __next40pxDefaultSize onClick={ browse }>
				{ __( 'Start from an example', 'castle-media-boxes' ) }
			</Button>
		);
	}

	if ( place === 'empty' ) {
		return (
			<div className="mbwp-examples is-offer">
				<div className="mbwp-examples__peek" aria-hidden="true">
					{ PEEK.map( ( name ) => (
						<img key={ name } src={ `${ ART }${ name }.jpg` } alt="" loading="lazy" />
					) ) }
				</div>
				<div>
					<h3>{ __( 'Or start from an example', 'castle-media-boxes' ) }</h3>
					<p>
						{ sprintf(
							/* translators: %d: number of examples */
							__( '%d ready-made grids drawn with illustrations that come with Media Boxes. See each one working, then create the one you like and change it as you want.', 'castle-media-boxes' ),
							count
						) }
					</p>
					<Button variant="secondary" onClick={ browse }>
						{ __( 'See the examples', 'castle-media-boxes' ) }
					</Button>
				</div>
			</div>
		);
	}

	if ( ! status?.added ) {
		return null;
	}
	const confirmRemove = () => {
		// eslint-disable-next-line no-alert
		if ( window.confirm( __( 'Remove the example grids and their pictures? Your own grids and pictures stay as they are.', 'castle-media-boxes' ) ) ) {
			remove();
		}
	};
	return (
		<section className="mbwp-examples is-added" aria-label={ __( 'Example grids', 'castle-media-boxes' ) }>
			<Dashicon icon="images-alt2" className="mbwp-examples__icon" />
			<p>
				{ sprintf(
					/* translators: 1: number of example grids, 2: number of example pictures */
					_n( 'You have %1$d example grid and %2$d example pictures in the media library.', 'You have %1$d example grids and %2$d example pictures in the media library.', status.grids.length, 'castle-media-boxes' ),
					status.grids.length,
					status.images
				) }
			</p>
			<div className="mbwp-examples__actions">
				<Button variant="tertiary" isDestructive isBusy={ busy } disabled={ busy } onClick={ confirmRemove }>
					{ busy ? __( 'Removing…', 'castle-media-boxes' ) : __( 'Remove examples', 'castle-media-boxes' ) }
				</Button>
			</div>
			{ error && (
				<Notice status="error" onRemove={ () => setError( '' ) }>
					{ error }
				</Notice>
			) }
		</section>
	);
}
