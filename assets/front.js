/**
 * Media Boxes for WordPress, front end. No dependencies.
 * - Loads the next items of a grid from the server (SPEC 4.2): the engine fires mb:need-items when the visitor
 *   wants more and the grid has `load.pending` items left; this answers with addItems().
 * - Applies the design rules (its colors) of a grid that arrived without a page (SPEC 5): the block and Elementor
 *   editors, Ajax.
 */
( function () {
	// On a page WordPress prints a grid's design rules with the stylesheets. Markup that arrives later carries them in
	// data-mbwp-css (Renderer::own_css): they become a style element right before the grid.
	const adopt = ( grid ) => {
		const css = grid?.getAttribute?.( 'data-mbwp-css' );
		if ( ! css ) {
			return;
		}
		const style = document.createElement( 'style' );
		style.textContent = css;
		grid.removeAttribute( 'data-mbwp-css' );
		grid.before( style );
	};
	document.querySelectorAll( 'media-boxes[data-mbwp-css]' ).forEach( adopt );
	document.addEventListener( 'mb:ready', ( event ) => adopt( event.target ) );

	document.addEventListener( 'mb:need-items', async ( event ) => {
		const grid = event.target;
		const base = grid.dataset?.mbwpItems;
		if ( ! base || typeof grid.addItems !== 'function' ) {
			return;
		}
		const url = new URL( base, window.location.href );
		url.searchParams.set( 'offset', grid.dataset.mbwpNext || '0' );
		url.searchParams.set( 'count', grid.dataset.mbwpCount || '24' );
		if ( grid.dataset.mbwpSeed ) {
			url.searchParams.set( 'seed', grid.dataset.mbwpSeed );
		}
		try {
			const res = await fetch( url, { headers: { Accept: 'application/json' } } );
			if ( ! res.ok ) {
				throw new Error( String( res.status ) );
			}
			const data = await res.json();
			const tpl = document.createElement( 'template' );
			tpl.innerHTML = String( data.html || '' ); // markup built and escaped by the plugin's Renderer.
			grid.dataset.mbwpNext = String( data.next );
			grid.addItems( Array.from( tpl.content.querySelectorAll( '.mb-item' ) ) );
			if ( data.done ) {
				grid.options = { load: { pending: 0 } };
			}
		} catch ( e ) {
			grid.addItems( [] ); // ends the wait; the next click asks again.
		}
	} );

}() );
