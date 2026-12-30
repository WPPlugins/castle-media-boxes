import { useEffect, useState } from '@wordpress/element';
import GridList from './GridList';
import Editor from './Editor';

// Route from the address bar: ?page=media-boxes (list) | &grid=new | &grid=123.
function readRoute() {
	const grid = new URLSearchParams( window.location.search ).get( 'grid' );
	if ( ! grid ) {
		return { view: 'list' };
	}
	return { view: 'edit', id: grid === 'new' ? null : Number( grid ) };
}

/** Opens a grid ('new' for the start screen, null for the list). `start: 'examples'` opens the example gallery. */
export function go( grid, start = '' ) {
	const url = new URL( window.location.href );
	url.searchParams.delete( 'start' );
	if ( start ) {
		url.searchParams.set( 'start', start );
	}
	if ( grid == null ) {
		url.searchParams.delete( 'grid' );
	} else {
		url.searchParams.set( 'grid', String( grid ) );
	}
	window.history.pushState( {}, '', url );
	window.dispatchEvent( new Event( 'mbwp:route' ) );
}

export default function App() {
	const [ route, setRoute ] = useState( readRoute );
	useEffect( () => {
		const update = () => setRoute( readRoute() );
		window.addEventListener( 'popstate', update );
		window.addEventListener( 'mbwp:route', update );
		return () => {
			window.removeEventListener( 'popstate', update );
			window.removeEventListener( 'mbwp:route', update );
		};
	}, [] );
	return route.view === 'list' ? <GridList /> : <Editor key={ route.id ?? 'new' } id={ route.id } />;
}
