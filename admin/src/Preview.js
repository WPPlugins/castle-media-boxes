import apiFetch from '@wordpress/api-fetch';
import { Button, Notice, Spinner } from '@wordpress/components';
import { useEffect, useRef, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { setIn } from './config';

const DEVICES = [
	{ name: 'desktop', label: __( 'Desktop', 'castle-media-boxes' ), icon: 'desktop', width: 1280 },
	{ name: 'tablet', label: __( 'Tablet', 'castle-media-boxes' ), icon: 'tablet', width: 768 },
	{ name: 'phone', label: __( 'Phone', 'castle-media-boxes' ), icon: 'smartphone', width: 390 },
];

// The iframe keeps the admin CSS away from the grid. It loads the engine once; each config change swaps the
// grid markup inside it, so the preview does not flash or lose its scroll position.
function frameDocument( engine ) {
	return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="${ engine.css }"><link rel="stylesheet" href="${ engine.front }"><script src="${ engine.js }" defer></script>
<style>html{color-scheme:light}body{margin:0;padding:24px;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#fff}
body.is-dark{background:#14161a}body.is-blank .mb-empty{display:none}.mbwp-preview-empty{color:#757575;text-align:center;padding:48px 16px}
.mbwp-preview-note{position:fixed;inset-inline:0;bottom:16px;width:max-content;max-width:calc(100% - 32px);margin:auto;padding:8px 14px;border-radius:6px;background:#1e1e1e;color:#fff;font-size:13px;opacity:0;transition:opacity .2s;pointer-events:none}
.mbwp-preview-note.is-on{opacity:1}
.mbwp-edit-chip{position:absolute;z-index:50;display:none;align-items:center;gap:4px;padding:5px 10px 5px 8px;border:0;border-radius:4px;background:var(--mbwp-admin,#2271b1);color:#fff;font:600 13px/1.2 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-shadow:0 2px 8px rgb(0 0 0/.25);cursor:pointer;transform:scale(var(--mbwp-unscale,1));transform-origin:0 0}
.mbwp-edit-chip.is-on{display:inline-flex}.mbwp-edit-chip svg{width:16px;height:16px;fill:currentColor}
.mbwp-edit-chip:focus-visible{outline:2px solid #fff;outline-offset:-4px}
[data-mbwp-hover]{outline:2px solid var(--mbwp-admin,#2271b1)!important;outline-offset:3px}
.mb-item[data-mbwp-picked]{outline:3px solid var(--mbwp-admin,#2271b1)!important;outline-offset:3px}</style>
</head><body><div id="root"></div></body></html>`;
}

/**
 * The preview works as on the site (SPEC 8.7): filters, lightbox, load more. Pointing at a part of the grid (AREAS)
 * outlines it and shows an "Edit" button on it, which opens its settings in the panel. Links would replace the
 * preview with another page with no way back: they stay put and a short note says why.
 */
function bindFrame(
	doc,
	pickRef,
) {
	if ( ! doc || doc.mbwpBound ) {
		return;
	}
	doc.mbwpBound = true;
	let timer = 0;
	const say = ( text ) => {
		let note = doc.querySelector( '.mbwp-preview-note' );
		if ( ! note ) {
			note = doc.createElement( 'div' );
			note.className = 'mbwp-preview-note';
			note.setAttribute( 'role', 'status' );
			doc.body.append( note );
		}
		note.textContent = text;
		note.classList.add( 'is-on' );
		clearTimeout( timer );
		timer = setTimeout( () => note.classList.remove( 'is-on' ), 2200 );
	};
	// The "Edit" button: one for the whole preview, moved to whatever the pointer is on.
	const AREAS = [
		[ '.mb-item', 'item', __( 'Edit', 'castle-media-boxes' ) ],
		[ '.mb-toolbar', 'filters', __( 'Edit filters', 'castle-media-boxes' ) ],
		[ '.mb-footer', 'loading', __( 'Edit loading', 'castle-media-boxes' ) ],
	];
	const chip = doc.createElement( 'button' );
	chip.type = 'button';
	chip.className = 'mbwp-edit-chip';
	let target = null;
	const hide = () => {
		target?.removeAttribute( 'data-mbwp-hover' );
		target = null;
		chip.classList.remove( 'is-on' );
	};
	const show = ( el ) => {
		if ( ! pickRef.current ) {
			return; // the example gallery: nothing to edit.
		}
		const found = AREAS.find( ( [ sel ] ) => el?.closest?.( sel ) );
		let next = found ? el.closest( found[ 0 ] ) : null;
		if ( ! next ) {
			if ( ! chip.contains( el ) ) {
				hide();
			}
			return;
		}
		if ( next !== target ) {
			target?.removeAttribute( 'data-mbwp-hover' );
			target = next;
			target.setAttribute( 'data-mbwp-hover', '' );
			chip.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m19 7-3-3-11 11-1 4 4-1L19 7Zm-6.5-.5 3 3"/></svg>';
			chip.append( found[ 2 ] );
			chip.dataset.area = found[ 1 ];
			chip.dataset.id = found[ 1 ] === 'item' ? target.getAttribute( 'data-id' ) || '' : '';
		}
		const r = target.getBoundingClientRect();
		const win = doc.defaultView;
		const pad = 8 * ( parseFloat( doc.documentElement.style.getPropertyValue( '--mbwp-unscale' ) ) || 1 );
		chip.style.top = `${ r.top + win.scrollY + pad }px`;
		chip.style.left = `${ r.left + win.scrollX + pad }px`;
		chip.classList.add( 'is-on' );
	};
	doc.addEventListener( 'mouseover', ( e ) => {
		if ( ! chip.isConnected ) {
			doc.body.append( chip );
		}
		show( e.target );
	} );
	doc.addEventListener( 'focusin', ( e ) => e.target !== chip && show( e.target ) );
	doc.documentElement.addEventListener( 'mouseleave', hide );
	doc.defaultView.addEventListener( 'scroll', () => target && show( target ), { passive: true } );
	chip.addEventListener( 'click', ( e ) => {
		e.preventDefault();
		e.stopPropagation();
		pickRef.current?.( { area: chip.dataset.area, id: chip.dataset.id } );
	} );
	doc.addEventListener( 'click', ( e ) => {
		const link = e.target.closest?.( 'a[href]' );
		if ( ! link || e.defaultPrevented ) {
			return;
		}
		e.preventDefault();
		say( __( 'Links do not open in the preview. They work on your site.', 'castle-media-boxes' ) );
	} );
	doc.addEventListener( 'submit', ( e ) => e.preventDefault() );
}

/**
 * `pictures` (SPEC 14): render with these example illustrations instead of the grid's own source, try mode only.
 */
export default function Preview( { config, onSample, onPick, picked = '', pictures = null } ) {
	const pickRef = useRef( onPick );
	pickRef.current = pictures ? null : onPick;
	const frame = useRef( null );
	const [ ready, setReady ] = useState( false );
	const [ loading, setLoading ] = useState( false );
	const [ device, setDevice ] = useState( 'desktop' );
	const [ count, setCount ] = useState( null );
	const [ failed, setFailed ] = useState( false );
	const [ attempt, setAttempt ] = useState( 0 );
	const request = useRef( 0 );
	// The enter animation plays on the first render and when it is the setting being changed; other edits
	// re-render without it, so the preview does not replay the animation on every change.
	const lastEnter = useRef( null );

	useEffect( () => {
		const ctrl = new AbortController();
		const n = ++request.current;
		setLoading( true );
		// Deep links would rewrite the iframe address: off in the preview.
		let previewConfig = setIn( config, 'options.deepLink', { filter: false, lightbox: false } );
		const enter = config.options?.enter ?? 'fade-up';
		if ( lastEnter.current !== null && lastEnter.current === enter ) {
			previewConfig = setIn( previewConfig, 'options.enter', 'none' );
		}
		lastEnter.current = enter;
		const timer = setTimeout( () => {
			const data = { config: previewConfig };
			const req = pictures
				? { path: '/mediaboxes/v1/examples/preview', data: { config: previewConfig, pictures } }
				: { path: '/mediaboxes/v1/preview', data };
			apiFetch( { ...req, method: 'POST', signal: ctrl.signal } )
				.then( ( res ) => {
					if ( n !== request.current || ! ready ) {
						return;
					}
					const doc = frame.current?.contentDocument;
					const root = doc?.getElementById( 'root' );
					if ( ! root ) {
						return;
					}
					const tpl = doc.createElement( 'template' );
					tpl.innerHTML = res.html; // markup built and escaped by the plugin's Renderer.
					const items = tpl.content.querySelectorAll( '.mb-item' ).length;
					// The first item, so the card style gallery can draw its thumbnails with the user's own photo.
					const first = tpl.content.querySelector( '.mb-item' );
					const img = first?.querySelector( '.mb-media img' );
					// A few more photos for the layout and hover drawings (Tiles.js).
					const images = [ ...tpl.content.querySelectorAll( '.mb-item .mb-media img' ) ].slice( 0, 8 ).map( ( el ) => el.getAttribute( 'src' ) );
					onSample?.(
						img
							? {
									src: img.getAttribute( 'src' ),
									title: first.querySelector( '.mb-title' )?.textContent.trim() || '',
									label: first.getAttribute( 'data-category' )?.split( ',' )[ 0 ].trim() || '',
									images,
							  }
							: null
					);
					setCount( items );
					// Outside a page the grid's design rules come in an attribute (Renderer); they become a style element here.
					tpl.content.querySelectorAll( 'media-boxes[data-mbwp-css]' ).forEach( ( el ) => {
						const style = doc.createElement( 'style' );
						style.textContent = el.getAttribute( 'data-mbwp-css' );
						el.removeAttribute( 'data-mbwp-css' );
						el.before( style );
					} );
					root.replaceChildren( tpl.content );
					markRef.current();
					if ( ! items ) {
						const p = doc.createElement( 'p' );
						p.className = 'mbwp-preview-empty';
						p.textContent = __( 'Nothing to show yet. Add images or choose another content source in the Content tab.', 'castle-media-boxes' );
						root.append( p );
					}
					// A dark grid without its own background is for a dark page: the preview page turns dark too.
					doc.body.classList.toggle( 'is-dark', config.options?.theme === 'dark' && config.design?.backdrop === false );
					doc.body.classList.toggle( 'is-blank', ! items ); // one empty message, not the engine's "nothing matches" too.
					setFailed( false );
					setLoading( false );
				} )
				.catch( ( e ) => {
					if ( e?.name !== 'AbortError' && n === request.current ) {
						setLoading( false );
						setFailed( true );
					}
				} );
		}, 300 );
		return () => {
			clearTimeout( timer );
			ctrl.abort();
		};
	}, [
		config,
		ready,
		attempt,
		pictures,
	] );

	// The item whose editor is open stays outlined, also after the preview re-renders.
	const markPicked = () => {
		const doc = frame.current?.contentDocument;
		if ( ! doc ) {
			return;
		}
		doc.querySelectorAll( '[data-mbwp-picked]' ).forEach( ( el ) => el.removeAttribute( 'data-mbwp-picked' ) );
		if ( picked ) {
			doc.querySelector( `.mb-item[data-id="${ picked }"]` )?.setAttribute( 'data-mbwp-picked', '' );
		}
	};
	const markRef = useRef( markPicked );
	markRef.current = markPicked;
	useEffect( () => markPicked(), [ picked, ready ] ); // eslint-disable-line react-hooks/exhaustive-deps

	// The page is rendered at the device width and scaled down to fit, so "Desktop" shows real desktop columns.
	const stage = useRef( null );
	const [ stageSize, setStageSize ] = useState( { w: 0, h: 0 } );
	useEffect( () => {
		const el = stage.current;
		if ( ! el ) {
			return;
		}
		const ro = new window.ResizeObserver( ( [ entry ] ) => setStageSize( { w: entry.contentRect.width, h: entry.contentRect.height } ) );
		ro.observe( el );
		return () => ro.disconnect();
	}, [] );
	const width = DEVICES.find( ( d ) => d.name === device ).width;
	const scale = stageSize.w ? Math.min( 1, stageSize.w / width ) : 1;
	// The "Edit" button keeps its real size however much the page is scaled down.
	useEffect( () => {
		frame.current?.contentDocument?.documentElement?.style.setProperty( '--mbwp-unscale', String( 1 / scale ) );
	}, [ scale, ready ] );

	return (
		<section className="mbwp-preview" aria-label={ __( 'Preview', 'castle-media-boxes' ) }>
			<div className="mbwp-preview__bar">
				<span className="mbwp-preview__title">
					{ __( 'Preview', 'castle-media-boxes' ) }
					<span className="mbwp-preview__count" aria-live="polite">{ count != null && ` · ${ sprintf( _n( '%d item', '%d items', count, 'castle-media-boxes' ), count ) }` }</span>
					{ loading && <Spinner /> }
				</span>
				{ ! pictures && onPick && (
					<span className="mbwp-preview__hint">{ __( 'Point at a card or the filters to edit them.', 'castle-media-boxes' ) }</span>
				) }
				<div className="mbwp-preview__devices" role="group" aria-label={ __( 'Preview size', 'castle-media-boxes' ) }>
					{ DEVICES.map( ( d ) => (
						<Button key={ d.name } icon={ d.icon } label={ d.label } isPressed={ device === d.name } onClick={ () => setDevice( d.name ) } size="compact" />
					) ) }
				</div>
			</div>
			{ failed && (
				<Notice status="error" isDismissible={ false } className="mbwp-preview__error">
					{ __( 'The preview could not be updated. Your settings are not lost.', 'castle-media-boxes' ) }{ ' ' }
					<Button variant="link" onClick={ () => setAttempt( ( a ) => a + 1 ) }>
						{ __( 'Try again', 'castle-media-boxes' ) }
					</Button>
				</Notice>
			) }
			<div className="mbwp-preview__stage" ref={ stage }>
				<iframe
					ref={ frame }
					title={ __( 'Grid preview', 'castle-media-boxes' ) }
					style={ {
						width,
						height: stageSize.h ? stageSize.h / scale : undefined,
						transform: scale < 1 ? `scale(${ scale })` : undefined,
						marginInline: scale < 1 ? 0 : 'auto',
					} }
					srcDoc={ frameDocument( window.mbwpAdmin.engine ) }
					onLoad={ ( e ) => {
						const doc = e.currentTarget.contentDocument;
						bindFrame(
							doc,
							pickRef,
						);
						doc?.documentElement.style.setProperty( '--mbwp-admin', getComputedStyle( document.body ).getPropertyValue( '--wp-admin-theme-color' ) || '#2271b1' );
						setReady( true );
					} }
				/>
			</div>
		</section>
	);
}
