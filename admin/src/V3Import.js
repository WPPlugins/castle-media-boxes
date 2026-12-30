import apiFetch from '@wordpress/api-fetch';
import { Button, Dashicon, Notice, Spinner } from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { go } from './App';

const KIND = {
	media: ( n ) => sprintf( _n( 'Media gallery · %d image', 'Media gallery · %d images', Number( n ), 'castle-media-boxes' ), Number( n ) ),
	posts: ( label ) => sprintf( __( 'Entries: %s', 'castle-media-boxes' ), label ),
	woocommerce: () => __( 'Products', 'castle-media-boxes' ),
};

/**
 * "Bring your grids from version 3" (SPEC 13): shown in the grid list while version 3 grids exist. Lists them,
 * imports the chosen ones as new grids, and says per grid what was left out.
 */
export default function V3Import( { onImported } ) {
	const [ list, setList ] = useState( null );
	const [ open, setOpen ] = useState( false );
	const [ picked, setPicked ] = useState( [] );
	const [ busy, setBusy ] = useState( false );
	const [ results, setResults ] = useState( null );
	const [ error, setError ] = useState( '' );

	const load = () =>
		apiFetch( { path: '/mediaboxes/v1/v3' } )
			.then( ( l ) => {
				setList( l );
				setPicked( l.filter( ( g ) => ! g.grid ).map( ( g ) => g.id ) );
			} )
			.catch( () => setList( [] ) );
	useEffect( () => {
		load();
	}, [] );

	if ( ! list || ! list.length ) {
		return null;
	}
	const left = list.filter( ( g ) => ! g.grid ).length;
	// Notes every imported grid has are said once, above the list.
	const ok = ( results || [] ).filter( ( r ) => r.grid );
	const common = ok.length > 1 ? ok[ 0 ].notes.filter( ( n ) => ok.every( ( r ) => r.notes.includes( n ) ) ) : [];

	const run = async () => {
		setBusy( true );
		setError( '' );
		try {
			const r = await apiFetch( { path: '/mediaboxes/v1/v3/import', method: 'POST', data: { ids: picked } } );
			setResults( r );
			await load();
			onImported?.();
		} catch ( e ) {
			setError( e.message );
		}
		setBusy( false );
	};

	return (
		<section className={ 'mbwp-v3' + ( left ? '' : ' is-done' ) } aria-labelledby="mbwp-v3-title">
			<div className="mbwp-v3__head">
				<div className="mbwp-v3__title">
					<Dashicon className="mbwp-v3__icon" icon={ left ? 'migrate' : 'yes-alt' } />
					<div>
					<h2 id="mbwp-v3-title">
						{ left
							? __( 'Bring your grids from Media Boxes version 3', 'castle-media-boxes' )
							: sprintf( _n( 'Your grid from Media Boxes version 3 is imported', 'All %d grids from Media Boxes version 3 are imported', list.length, 'castle-media-boxes' ), list.length ) }
					</h2>
					<p>
						{ left
							? sprintf( _n( '%d grid made with version 3 is not here yet.', '%d grids made with version 3 are not here yet.', left, 'castle-media-boxes' ), left ) + ' '
							: '' }
						{ __( 'When you turn version 3 off, its shortcodes show the imported grids. Your pages need no changes.', 'castle-media-boxes' ) }
					</p>
					</div>
				</div>
				<Button variant={ left ? 'primary' : 'tertiary' } aria-expanded={ open } onClick={ () => setOpen( ! open ) }>
					{ open ? __( 'Hide the list', 'castle-media-boxes' ) : left ? __( 'Review and import', 'castle-media-boxes' ) : __( 'Show the list', 'castle-media-boxes' ) }
				</Button>
			</div>

			{ results && (
				<Notice status="success" onRemove={ () => setResults( null ) } className="mbwp-v3__results">
					<p>
						<strong>{ sprintf( _n( '%d grid imported.', '%d grids imported.', results.filter( ( r ) => r.grid ).length, 'castle-media-boxes' ), results.filter( ( r ) => r.grid ).length ) }</strong>{ ' ' }
						{ __( 'Check each one in the editor; this is what could not come along:', 'castle-media-boxes' ) }
					</p>
					{ common.length > 0 && (
						<p>
							{ __( 'For all of them:', 'castle-media-boxes' ) } { common.join( ' ' ) }
						</p>
					) }
					<ul>
						{ results.map( ( r ) => (
							<li key={ r.id }>
								{ r.grid ? (
									<Button variant="link" onClick={ () => go( r.grid ) }>
										{ r.name }
									</Button>
								) : (
									<strong>{ r.name }</strong>
								) }
								{ r.notes.filter( ( n ) => ! common.includes( n ) ).length ? (
									<ul>
										{ r.notes.filter( ( n ) => ! common.includes( n ) ).map( ( n ) => (
											<li key={ n }>{ n }</li>
										) ) }
									</ul>
								) : (
									<span>{ ' ' + __( '— everything came along.', 'castle-media-boxes' ) }</span>
								) }
							</li>
						) ) }
					</ul>
				</Notice>
			) }
			{ error && <Notice status="error" onRemove={ () => setError( '' ) }>{ error }</Notice> }

			{ open && (
				<div className="mbwp-v3__list">
					<table className="widefat striped">
						<thead>
							<tr>
								<td className="check-column">
									<input
										type="checkbox"
										aria-label={ __( 'Select all', 'castle-media-boxes' ) }
										checked={ picked.length === list.length }
										ref={ ( el ) => el && ( el.indeterminate = picked.length > 0 && picked.length < list.length ) }
										onChange={ ( e ) => setPicked( e.target.checked ? list.map( ( g ) => g.id ) : [] ) }
									/>
								</td>
								<th>{ __( 'Version 3 grid', 'castle-media-boxes' ) }</th>
								<th>{ __( 'Shows', 'castle-media-boxes' ) }</th>
								<th>{ __( 'Shortcode', 'castle-media-boxes' ) }</th>
								<th>{ __( 'In 4.0', 'castle-media-boxes' ) }</th>
							</tr>
						</thead>
						<tbody>
							{ list.map( ( g ) => (
								<tr key={ g.id }>
									<td className="check-column">
										<input
											type="checkbox"
											aria-label={ sprintf( __( 'Import %s', 'castle-media-boxes' ), g.name ) }
											checked={ picked.includes( g.id ) }
											onChange={ ( e ) => setPicked( e.target.checked ? [ ...picked, g.id ] : picked.filter( ( x ) => x !== g.id ) ) }
										/>
									</td>
									<td><strong>{ g.name }</strong></td>
									<td>{ KIND[ g.kind ]?.( g.detail ) }</td>
									<td><code>{ g.shortcode }</code></td>
									<td>
										{ g.grid ? (
											<Button variant="link" onClick={ () => go( g.grid ) }>
												{ __( 'Imported, open it', 'castle-media-boxes' ) }
											</Button>
										) : (
											<span className="mbwp-v3__no">{ __( 'Not yet', 'castle-media-boxes' ) }</span>
										) }
									</td>
								</tr>
							) ) }
						</tbody>
					</table>
					<div className="mbwp-v3__foot">
						<p className="mbwp-help">
							{ __( 'Each one becomes a new grid; version 3 and its grids are not changed. Importing one again makes a new copy, and its shortcode shows the copy.', 'castle-media-boxes' ) }
						</p>
						<Button variant="primary" isBusy={ busy } disabled={ busy || ! picked.length } onClick={ run }>
							{ busy
								? __( 'Importing…', 'castle-media-boxes' )
								: sprintf( _n( 'Import %d grid', 'Import %d grids', picked.length, 'castle-media-boxes' ), picked.length ) }
						</Button>
					</div>
				</div>
			) }
			{ ! list && <Spinner /> }
		</section>
	);
}
