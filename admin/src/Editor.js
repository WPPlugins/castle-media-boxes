import apiFetch from '@wordpress/api-fetch';
import { speak } from '@wordpress/a11y';
import { Button, Dashicon, Dropdown, Notice, Snackbar, Spinner, TabPanel, TextControl } from '@wordpress/components';
import { useCallback, useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { displayShortcut } from '@wordpress/keycodes';
import { go } from './App';
import CopyButton from './CopyButton';
import Preview from './Preview';
import StartScreen from './StartScreen';
import { DEFAULT_CONFIG } from './config';
import { ContentTab, LayoutTab, FiltersTab, LoadingTab, LightboxTab, AdvancedTab } from './Settings';
import { CardTab } from './Card';

const HISTORY_GAP = 600; // ms
const HISTORY_MAX = 100;

const TABS = [
	{ name: 'content', title: __( 'Content', 'castle-media-boxes' ), Comp: ContentTab },
	{ name: 'layout', title: __( 'Layout', 'castle-media-boxes' ), Comp: LayoutTab },
	{ name: 'card', title: __( 'Card', 'castle-media-boxes' ), Comp: CardTab },
	{ name: 'filters', title: __( 'Filters', 'castle-media-boxes' ), Comp: FiltersTab },
	{ name: 'loading', title: __( 'Loading', 'castle-media-boxes' ), Comp: LoadingTab },
	{ name: 'lightbox', title: __( 'Lightbox', 'castle-media-boxes' ), Comp: LightboxTab },
	{ name: 'advanced', title: __( 'Advanced', 'castle-media-boxes' ), Comp: AdvancedTab },
];

export default function Editor( { id: initialId } ) {
	const [ id, setId ] = useState( initialId );
	const [ title, setTitle ] = useState( initialId ? '' : __( 'New grid', 'castle-media-boxes' ) );
	const [ config, setConfig ] = useState( initialId ? null : DEFAULT_CONFIG );
	const [ dirty, setDirty ] = useState( ! initialId );
	const [ saving, setSaving ] = useState( false );
	const [ notice, setNotice ] = useState( null );
	const [ sources, setSources ] = useState( null );
	const [ toast, setToast ] = useState( null );
	const [ sample, setSample ] = useState( null );
	const [ started, setStarted ] = useState( !! initialId ); // a new grid starts on the start screen (SPEC 8.7)
	// The open tab, so a click in the preview can open the right one (SPEC 8.7). The panel remounts on a jump.
	const [ tab, setTab ] = useState( 'content' );
	const [ tabKey, setTabKey ] = useState( 0 );
	const [ focusItem, setFocusItem ] = useState( null );
	const [ picked, setPicked ] = useState( null ); // attachment id whose item editor is open
	const settingsRef = useRef( null );
	const openTab = ( name ) => {
		setTab( name );
		setTabKey( ( k ) => k + 1 );
		requestAnimationFrame( () => settingsRef.current?.scrollTo( { top: 0 } ) );
	};

	// The editor fills the window (SPEC 8.7): the page does not scroll, only the settings do.
	useEffect( () => {
		document.body.classList.add( 'mbwp-is-editing' );
		return () => document.body.classList.remove( 'mbwp-is-editing' );
	}, [] );

	useEffect( () => {
		apiFetch( { path: '/mediaboxes/v1/sources' } ).then( setSources ).catch( () => setSources( { postTypes: [], imageSizes: [] } ) );
		if ( initialId ) {
			apiFetch( { path: `/mediaboxes/v1/grids/${ initialId }` } )
				.then( ( g ) => {
					setTitle( g.title );
					setConfig( g.config );
					savedRef.current = g.config;
				} )
				.catch( ( e ) => setNotice( { status: 'error', text: e.message } ) );
		}
	}, [ initialId ] );

	// Undo history (SPEC 8.4). Changes less than HISTORY_GAP ms apart (typing, dragging a slider) are one step;
	// a bulk change (template, card style) is always its own step and shows a snackbar with Undo.
	const configRef = useRef( config );
	configRef.current = config;
	const history = useRef( { past: [], future: [], at: 0 } );
	const savedRef = useRef( null ); // the config as last loaded or saved, so undoing back to it reads "Saved".
	const titleDirty = useRef( false );
	const [ , setSteps ] = useState( 0 );
	const refreshSteps = () => setSteps( ( n ) => n + 1 );

	const update = useCallback( ( next, { announce } = {} ) => {
		const h = history.current;
		const now = Date.now();
		if ( configRef.current && ( announce || now - h.at > HISTORY_GAP ) ) {
			h.past.push( configRef.current );
			if ( h.past.length > HISTORY_MAX ) {
				h.past.shift();
			}
		}
		h.at = announce ? 0 : now;
		h.future = [];
		configRef.current = next;
		setConfig( next );
		setDirty( true );
		refreshSteps();
		if ( announce ) {
			setToast( { text: announce, id: now } );
		}
	}, [] );

	const step = useCallback( ( from, to, message ) => {
		const h = history.current;
		if ( ! h[ from ].length ) {
			return;
		}
		h[ to ].push( configRef.current );
		const next = h[ from ].pop();
		h.at = 0;
		configRef.current = next;
		setConfig( next );
		setDirty( next !== savedRef.current || titleDirty.current );
		setToast( null );
		refreshSteps();
		speak( message );
	}, [] );
	const undo = useCallback( () => step( 'past', 'future', __( 'Change undone.', 'castle-media-boxes' ) ), [ step ] );
	const redo = useCallback( () => step( 'future', 'past', __( 'Change redone.', 'castle-media-boxes' ) ), [ step ] );

	const save = useCallback( async () => {
		if ( ! config || saving ) {
			return;
		}
		setSaving( true );
		setNotice( null );
		try {
			const g = await apiFetch( {
				path: id ? `/mediaboxes/v1/grids/${ id }` : '/mediaboxes/v1/grids',
				method: id ? 'PUT' : 'POST',
				data: { title, config },
			} );
			// Keep the object the history holds, so undoing back to this point reads "Saved".
			savedRef.current = config;
			titleDirty.current = false;
			setDirty( false );
			if ( ! id ) {
				setId( g.id );
				const url = new URL( window.location.href );
				url.searchParams.set( 'grid', String( g.id ) );
				window.history.replaceState( {}, '', url );
			}
			setNotice( { status: 'success', text: __( 'Grid saved.', 'castle-media-boxes' ) } );
		} catch ( e ) {
			setNotice( { status: 'error', text: e.message } );
		}
		setSaving( false );
	}, [ config, id, saving, title ] );

	// Ctrl/Cmd+S saves; leaving with unsaved changes asks first.
	const saveRef = useRef( save );
	saveRef.current = save;
	useEffect( () => {
		const onKey = ( e ) => {
			if ( ! ( e.metaKey || e.ctrlKey ) || e.altKey ) {
				return;
			}
			const key = e.key.toLowerCase();
			if ( key === 's' ) {
				e.preventDefault();
				saveRef.current();
				return;
			}
			// Ctrl/Cmd+Z undoes, Shift+Ctrl/Cmd+Z or Ctrl+Y redoes. Text fields and the media modal keep their own undo.
			const t = e.target;
			const typing = t?.isContentEditable || t?.tagName === 'TEXTAREA' || ( t?.tagName === 'INPUT' && ! [ 'checkbox', 'radio', 'button', 'range', 'submit' ].includes( t.type ) );
			if ( typing || document.body.classList.contains( 'modal-open' ) ) {
				return;
			}
			if ( key === 'z' ) {
				e.preventDefault();
				( e.shiftKey ? redo : undo )();
			} else if ( key === 'y' && ! e.metaKey ) {
				e.preventDefault();
				redo();
			}
		};
		window.addEventListener( 'keydown', onKey );
		return () => window.removeEventListener( 'keydown', onKey );
	}, [ undo, redo ] );
	useEffect( () => {
		if ( ! dirty || ! started ) {
			return;
		}
		const warn = ( e ) => {
			e.preventDefault();
			e.returnValue = '';
		};
		window.addEventListener( 'beforeunload', warn );
		return () => window.removeEventListener( 'beforeunload', warn );
	}, [ dirty, started ] );

	const back = () => {
		// eslint-disable-next-line no-alert
		if ( dirty && ! window.confirm( __( 'You have unsaved changes. Leave without saving?', 'castle-media-boxes' ) ) ) {
			return;
		}
		go( null );
	};

	// A click in the preview's Edit mode.
	const pick = ( { area, id: itemId } ) => {
		if ( area !== 'item' ) {
			openTab( area );
			return;
		}
		if ( config.source.type === 'media' && /^a\d+$/.test( itemId ) ) {
			openTab( 'content' );
			setFocusItem( { id: Number( itemId.slice( 1 ) ), at: Date.now() } );
			return;
		}
		// A post (of any post type): its own card settings live on its edit screen; the grid's look is in the Card tab.
		openTab( 'card' );
		if ( /^p\d+$/.test( itemId ) ) {
			setToast( {
				id: Date.now(),
				text: __( 'This sets the look of every card. To change one entry, open it.', 'castle-media-boxes' ),
				actions: [ { label: __( 'Open the entry', 'castle-media-boxes' ), url: `post.php?post=${ itemId.slice( 1 ) }&action=edit` } ],
			} );
		}
	};

	if ( ! started ) {
		return (
			<StartScreen
				onBack={ () => go( null ) }
				onStart={ ( next ) => {
					configRef.current = next;
					setConfig( next );
					setStarted( true );
				} }
			/>
		);
	}

	const shortcode = id ? `[${ window.mbwpAdmin.shortcodeTag } id="${ id }"]` : '';

	return (
		<div className="mbwp-editor">
			<header className="mbwp-editor__bar">
				<Button variant="tertiary" icon="arrow-left-alt2" onClick={ back }>
					{ __( 'All grids', 'castle-media-boxes' ) }
				</Button>
				<TextControl
					className="mbwp-editor__title"
					label={ __( 'Grid name', 'castle-media-boxes' ) }
					hideLabelFromVision
					value={ title }
					onChange={ ( v ) => {
						setTitle( v );
						titleDirty.current = true;
						setDirty( true );
					} }
					__nextHasNoMarginBottom
					__next40pxDefaultSize
				/>
				<div className="mbwp-editor__history">
					<Button
						icon="undo"
						label={ __( 'Undo', 'castle-media-boxes' ) }
						shortcut={ displayShortcut.primary( 'z' ) }
						disabled={ ! history.current.past.length }
						accessibleWhenDisabled
						onClick={ undo }
						size="compact"
					/>
					<Button
						icon="redo"
						label={ __( 'Redo', 'castle-media-boxes' ) }
						shortcut={ displayShortcut.primaryShift( 'z' ) }
						disabled={ ! history.current.future.length }
						accessibleWhenDisabled
						onClick={ redo }
						size="compact"
					/>
				</div>
				<div className="mbwp-editor__bar-end">
					<span className={ 'mbwp-editor__state' + ( dirty ? ' is-dirty' : '' ) } aria-live="polite">
						{ dirty ? (
							__( 'Unsaved changes', 'castle-media-boxes' )
						) : (
							<>
								<Dashicon icon="yes" />
								{ __( 'Saved', 'castle-media-boxes' ) }
							</>
						) }
					</span>
					{ shortcode && (
						<Dropdown
							popoverProps={ { placement: 'bottom-end', shift: true } }
							renderToggle={ ( { isOpen, onToggle } ) => (
								<Button variant="secondary" onClick={ onToggle } aria-expanded={ isOpen } __next40pxDefaultSize>
									{ __( 'Add to a page', 'castle-media-boxes' ) }
								</Button>
							) }
							renderContent={ () => (
								<div className="mbwp-embed">
									<p className="mbwp-embed__lead">{ __( 'In the block editor, add the Media Boxes block and choose this grid.', 'castle-media-boxes' ) }</p>
									<p className="mbwp-embed__or">{ __( 'Anywhere else, paste this shortcode:', 'castle-media-boxes' ) }</p>
									<div className="mbwp-embed__code">
										<code>{ shortcode }</code>
										<CopyButton text={ shortcode } />
									</div>
								</div>
							) }
						/>
					) }
					<Button variant="primary" onClick={ save } isBusy={ saving } disabled={ ! config || saving || ( id && ! dirty ) } accessibleWhenDisabled __next40pxDefaultSize>
						{ __( 'Save', 'castle-media-boxes' ) }
					</Button>
				</div>
			</header>
			{ notice && (
				<Notice status={ notice.status } onRemove={ () => setNotice( null ) } className="mbwp-editor__notice">
					{ notice.text }
				</Notice>
			) }
			{ ! config ? (
				<Spinner />
			) : (
				<div className="mbwp-editor__body">
					<aside className="mbwp-editor__settings" ref={ settingsRef }>
						<TabPanel key={ tabKey } className="mbwp-tabs" initialTabName={ tab } onSelect={ setTab } tabs={ TABS.map( ( { name, title: t } ) => ( { name, title: t } ) ) }>
							{ ( tab ) => {
								const { Comp } = TABS.find( ( t ) => t.name === tab.name );
								return (
									<div className="mbwp-tab">
										<Comp config={ config } update={ update } sources={ sources } sample={ sample } focusItem={ focusItem } onSelectItem={ setPicked } />
									</div>
								);
							} }
						</TabPanel>
					</aside>
					<Preview config={ config } onSample={ setSample } onPick={ pick } picked={ picked ? `a${ picked }` : '' } />
				</div>
			) }
			{ toast && (
				<div className="mbwp-toast">
					<Snackbar
						key={ toast.id }
						actions={ toast.actions || [ { label: __( 'Undo', 'castle-media-boxes' ), onClick: undo } ] }
						onRemove={ () => setToast( null ) }
					>
						{ toast.text }
					</Snackbar>
				</div>
			) }
		</div>
	);
}
