import apiFetch from '@wordpress/api-fetch';
import { Button, DropdownMenu, MenuGroup, MenuItem, Notice, SearchControl, Spinner } from '@wordpress/components';
import { useEffect, useRef, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { addQueryArgs } from '@wordpress/url';
import { go } from './App';
import CopyButton from './CopyButton';
import { LayoutSketch } from './Tiles';
import V3Import from './V3Import';
import Examples, { useExamples } from './Examples';

const SOURCE_LABELS = {
	media: __( 'Media library', 'castle-media-boxes' ),
	posts: __( 'Posts', 'castle-media-boxes' ),
};

let ABOUT = __( 'A grid shows your images or posts with filters and a lightbox. Create one, then add it to any page with the Media Boxes block or its shortcode.', 'castle-media-boxes' );

const LAYOUT_LABELS = {
	masonry: __( 'Masonry', 'castle-media-boxes' ),
	grid: __( 'Grid', 'castle-media-boxes' ),
};

// Saves an export as a .json file (SPEC 7.1).
function download( data, name ) {
	const blob = new window.Blob( [ JSON.stringify( data, null, '\t' ) ], { type: 'application/json' } );
	const a = document.createElement( 'a' );
	a.href = URL.createObjectURL( blob );
	a.download = `${ name }-${ new Date().toISOString().slice( 0, 10 ) }.json`;
	document.body.append( a );
	a.click();
	a.remove();
	setTimeout( () => URL.revokeObjectURL( a.href ), 1000 );
}

const slug = ( text ) => String( text || 'grid' ).toLowerCase().normalize( 'NFD' ).replace( /\p{M}+/gu, '' ).replace( /[^a-z0-9]+/g, '-' ).replace( /^-+|-+$/g, '' ) || 'grid';

// What an import made and what it could not find, in words.
function importSummary( r ) {
	const done = [];
	if ( r.grids.length ) {
		done.push( sprintf( _n( '%d grid', '%d grids', r.grids.length, 'castle-media-boxes' ), r.grids.length ) );
	}
	const lines = [ done.length ? sprintf( __( 'Imported %s.', 'castle-media-boxes' ), done.join( __( ' and ', 'castle-media-boxes' ) ) ) : __( 'Nothing new to import.', 'castle-media-boxes' ) ];
	const m = r.missing || {};
	if ( m.images ) {
		lines.push( sprintf( _n( '%d image was not found on this site or could not be copied, so it was left out.', '%d images were not found on this site or could not be copied, so they were left out.', m.images, 'castle-media-boxes' ), m.images ) );
	}
	if ( m.terms || m.posts || m.users ) {
		lines.push( __( 'Some categories, picked entries or authors do not exist on this site and were left out of the query. Check the Content tab.', 'castle-media-boxes' ) );
	}
	return lines;
}

export default function GridList() {
	const [ grids, setGrids ] = useState( null );
	const [ error, setError ] = useState( '' );
	const [ notice, setNotice ] = useState( null );
	const [ busy, setBusy ] = useState( false );
	const [ query, setQuery ] = useState( '' );
	const file = useRef();
	const shown = ( grids || [] ).filter( ( g ) => ! query || ( g.title || '' ).toLowerCase().includes( query.toLowerCase() ) || String( g.id ) === query.trim() );

	const exportGrids = ( ids, name ) =>
		apiFetch( {
			path: addQueryArgs( '/mediaboxes/v1/export', {
				ids: ids.join( ',' ),
			} ),
		} )
			.then( ( data ) => download( data, name ) )
			.catch( ( e ) => setError( e.message ) );

	const importFile = async ( event ) => {
		const picked = event.target.files?.[ 0 ];
		event.target.value = '';
		if ( ! picked ) {
			return;
		}
		setError( '' );
		setNotice( null );
		let data;
		try {
			data = JSON.parse( await picked.text() );
		} catch ( e ) {
			setError( __( 'This file could not be read. Choose a .json file exported from Media Boxes.', 'castle-media-boxes' ) );
			return;
		}
		setBusy( true );
		try {
			const result = await apiFetch( { path: '/mediaboxes/v1/import', method: 'POST', data: { data } } );
			setNotice( { lines: importSummary( result ), grids: result.grids } );
			load();
		} catch ( e ) {
			setError( e.message );
		} finally {
			setBusy( false );
		}
	};

	const load = () =>
		apiFetch( { path: '/mediaboxes/v1/grids' } )
			.then( setGrids )
			.catch( ( e ) => setError( e.message ) );
	const examples = useExamples( load );
	useEffect( () => {
		load();
	}, [] );

	const duplicate = ( id ) =>
		apiFetch( { path: `/mediaboxes/v1/grids/${ id }/duplicate`, method: 'POST' } ).then( load ).catch( ( e ) => setError( e.message ) );
	const remove = ( grid ) => {
		// eslint-disable-next-line no-alert
		if ( ! window.confirm( sprintf( __( 'Move "%s" to the trash? Pages that use it will show nothing.', 'castle-media-boxes' ), grid.title ) ) ) {
			return;
		}
		apiFetch( { path: `/mediaboxes/v1/grids/${ grid.id }`, method: 'DELETE' } ).then( load ).catch( ( e ) => setError( e.message ) );
	};

	return (
		<div className="mbwp-list">
			<header className="mbwp-list__head">
				<h1>{ __( 'Media Boxes', 'castle-media-boxes' ) }</h1>
				<div className="mbwp-list__tools">
					{ grids?.length > 0 && <Examples examples={ examples } place="tools" /> }
					<Button variant="primary" icon="plus-alt2" __next40pxDefaultSize onClick={ () => go( 'new' ) }>
						{ __( 'Create grid', 'castle-media-boxes' ) }
					</Button>
					{ /* Import and export are rare: one menu instead of two more buttons. */ }
					<DropdownMenu
						className="mbwp-list__more"
						icon="ellipsis"
						label={ __( 'Import and export', 'castle-media-boxes' ) }
						toggleProps={ { __next40pxDefaultSize: true, isBusy: busy, disabled: busy } }
					>
						{ ( { onClose } ) => (
							<MenuGroup>
								<MenuItem
									onClick={ () => {
										onClose();
										file.current?.click();
									} }
								>
									{ __( 'Import grids…', 'castle-media-boxes' ) }
								</MenuItem>
								{ grids?.length > 0 && (
									<MenuItem
										onClick={ () => {
											onClose();
											exportGrids( grids.map( ( g ) => g.id ), 'media-boxes' );
										} }
									>
										{ __( 'Export all grids', 'castle-media-boxes' ) }
									</MenuItem>
								) }
							</MenuGroup>
						) }
					</DropdownMenu>
				</div>
				<input ref={ file } type="file" accept=".json,application/json" hidden onChange={ importFile } aria-label={ __( 'Media Boxes export file', 'castle-media-boxes' ) } />
			</header>
			<V3Import onImported={ load } />
			<Examples examples={ examples } place="top" />
			{ error && <Notice status="error" onRemove={ () => setError( '' ) }>{ error }</Notice> }
			{ notice && (
				<Notice status={ notice.lines.length > 1 && notice.grids.length === 0 ? 'warning' : 'success' } onRemove={ () => setNotice( null ) }>
					{ notice.lines.map( ( line ) => <p key={ line }>{ line }</p> ) }
					{ notice.grids.length === 1 && (
						<Button variant="link" onClick={ () => go( notice.grids[ 0 ].id ) }>
							{ sprintf( __( 'Open "%s"', 'castle-media-boxes' ), notice.grids[ 0 ].title ) }
						</Button>
					) }
				</Notice>
			) }
			{ grids === null && ! error && <Spinner /> }
			{ grids && grids.length === 0 && (
				<div className="mbwp-empty">
					<h2>{ __( 'No grids yet', 'castle-media-boxes' ) }</h2>
					<p>{ ABOUT }</p>
					<Button variant="primary" onClick={ () => go( 'new' ) }>
						{ __( 'Create your first grid', 'castle-media-boxes' ) }
					</Button>
					<Examples examples={ examples } place="empty" />
				</div>
			) }
			{ grids && grids.length > 6 && (
				<SearchControl __nextHasNoMarginBottom className="mbwp-list__search" label={ __( 'Search grids', 'castle-media-boxes' ) } value={ query } onChange={ setQuery } />
			) }
			{ grids && grids.length > 0 && shown.length === 0 && (
				<p className="mbwp-help">{ __( 'No grid has that name.', 'castle-media-boxes' ) }</p>
			) }
			{ grids && grids.length > 0 && (
				<ul className="mbwp-cards">
					{ shown.map( ( g ) => {
						const name = g.title || __( '(no name)', 'castle-media-boxes' );
						const layout = g.config.options?.layout || 'masonry';
						const open = ( e ) => {
							e.preventDefault();
							go( g.id );
						};
						return (
							<li key={ g.id } className="mbwp-card">
								<a className="mbwp-card__thumb" href={ `?page=media-boxes&grid=${ g.id }` } onClick={ open } tabIndex={ -1 } aria-hidden="true">
									{ g.thumbs?.length ? (
										<span className={ `mbwp-card__photos is-${ Math.min( 3, g.thumbs.length ) }` }>
											{ g.thumbs.slice( 0, 3 ).map( ( src ) => <img key={ src } src={ src } alt="" loading="lazy" /> ) }
										</span>
									) : (
										<LayoutSketch layout={ layout } />
									) }
								</a>
								<div className="mbwp-card__body">
									<h2 className="mbwp-card__name">
										<a href={ `?page=media-boxes&grid=${ g.id }` } onClick={ open }>{ name }</a>
									</h2>
									<p className="mbwp-card__meta">
										{ [
											SOURCE_LABELS[ g.config.source.type ],
											sprintf( _n( '%d item', '%d items', g.items || 0, 'castle-media-boxes' ), g.items || 0 ),
											LAYOUT_LABELS[ layout ],
										].filter( Boolean ).join( ' · ' ) }
									</p>
									<div className="mbwp-card__foot">
										<code>{ g.shortcode }</code>
										<CopyButton text={ g.shortcode } />
										<DropdownMenu
											className="mbwp-card__more"
											icon="ellipsis"
											label={ sprintf( __( 'More actions for %s', 'castle-media-boxes' ), name ) }
											toggleProps={ { size: 'compact' } }
										>
											{ ( { onClose } ) => (
												<>
													<MenuGroup>
														<MenuItem onClick={ () => { onClose(); duplicate( g.id ); } }>{ __( 'Duplicate', 'castle-media-boxes' ) }</MenuItem>
														<MenuItem onClick={ () => { onClose(); exportGrids( [ g.id ], `media-boxes-${ slug( g.title ) }` ); } }>{ __( 'Export', 'castle-media-boxes' ) }</MenuItem>
													</MenuGroup>
													<MenuGroup>
														<MenuItem isDestructive onClick={ () => { onClose(); remove( g ); } }>{ __( 'Move to trash', 'castle-media-boxes' ) }</MenuItem>
													</MenuGroup>
												</>
											) }
										</DropdownMenu>
									</div>
								</div>
							</li>
						);
					} ) }
				</ul>
			) }
		</div>
	);
}
