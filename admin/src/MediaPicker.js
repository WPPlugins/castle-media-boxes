import { Button, TextControl, TextareaControl } from '@wordpress/components';
import { useEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { AltField } from './AltField';

const common = { __nextHasNoMarginBottom: true, __next40pxDefaultSize: true };

// Library data (thumbnail, title, caption) for attachment ids, loaded once per id and shared.
function useAttachments( ids ) {
	const [ data, setData ] = useState( {} );
	useEffect( () => {
		const missing = ids.filter( ( id ) => ! data[ id ] );
		if ( ! missing.length || ! window.wp?.media ) {
			return;
		}
		const query = window.wp.media.query( { post__in: missing, posts_per_page: missing.length } );
		query.more().then( () => {
			const next = {};
			query.each( ( m ) => {
				next[ m.id ] = toThumb( m.toJSON() );
			} );
			setData( ( d ) => ( { ...d, ...next } ) );
		} );
	}, [ ids.join( ',' ) ] ); // eslint-disable-line react-hooks/exhaustive-deps
	const add = ( list ) => setData( ( d ) => ( { ...d, ...Object.fromEntries( list.map( ( m ) => [ m.id, toThumb( m ) ] ) ) } ) );
	const patch = ( id, fields ) => setData( ( d ) => ( { ...d, [ id ]: { ...d[ id ], ...fields } } ) );
	return [ data, add, patch ];
}

function toThumb( m ) {
	const sizes = m.sizes || {};
	const url = sizes.thumbnail?.url || sizes.medium?.url || m.image?.src || m.icon || m.url;
	return { url, title: m.title || '', caption: m.caption || '', alt: m.alt || '', image: m.type === 'image', video: m.type === 'video' };
}

function openFrame( { title, button, type, onSelect } ) {
	const frame = window.wp.media( { title, button: { text: button }, library: { type }, multiple: 'add' } );
	frame.on( 'select', () => onSelect( frame.state().get( 'selection' ).toJSON() ) );
	frame.open();
}

/**
 * Chosen media, in order (SPEC 8.3). Add with the WordPress media modal, drag or use the arrow buttons to reorder,
 * select one to change how that item looks in this grid.
 */
export default function MediaPicker( {
	ids, overrides, onChange, onOverrides, linkMode, focus, onSelect,
} ) {
	const [ media, addMedia, patchMedia ] = useAttachments( ids );
	const [ dragging, setDragging ] = useState( null );
	const [ selected, setSelected ] = useState( null );
	const tiles = useRef( {} );
	const all = overrides && ! Array.isArray( overrides ) ? overrides : {};

	useEffect( () => {
		if ( selected && ! ids.includes( selected ) ) {
			setSelected( null );
		}
	}, [ ids, selected ] );

	// The preview marks the item whose editor is open (SPEC 8.7); nothing is marked once the picker closes.
	useEffect( () => {
		onSelect?.( selected );
	}, [ selected ] ); // eslint-disable-line react-hooks/exhaustive-deps
	useEffect( () => () => onSelect?.( null ), [] ); // eslint-disable-line react-hooks/exhaustive-deps

	// A card clicked in the preview's Edit mode (SPEC 8.7): open its editor and bring it into view.
	useEffect( () => {
		if ( ! focus || ! ids.includes( focus.id ) ) {
			return;
		}
		setSelected( focus.id );
		requestAnimationFrame( () => {
			const tile = tiles.current[ focus.id ];
			tile?.scrollIntoView( { block: 'nearest' } );
			tile?.closest( '.mbwp-media' )?.querySelector( '.mbwp-item' )?.scrollIntoView( { block: 'start', behavior: 'smooth' } );
		} );
	}, [ focus ] ); // eslint-disable-line react-hooks/exhaustive-deps

	const add = () =>
		openFrame( {
			title: __( 'Add to the grid', 'castle-media-boxes' ),
			button: __( 'Add to grid', 'castle-media-boxes' ),
			type: [ 'image', 'video' ],
			onSelect: ( picked ) => {
				addMedia( picked );
				const fresh = picked.map( ( m ) => m.id ).filter( ( id ) => ! ids.includes( id ) );
				onChange( [ ...ids, ...fresh ] );
			},
		} );

	const move = ( from, to ) => {
		if ( from === null || from === to || to < 0 || to >= ids.length ) {
			return;
		}
		const next = [ ...ids ];
		const [ id ] = next.splice( from, 1 );
		next.splice( to, 0, id );
		onChange( next );
	};

	const remove = ( id ) => {
		const rest = { ...all };
		delete rest[ id ];
		onChange( ids.filter( ( x ) => x !== id ), rest ); // one update, so neither change is lost.
	};

	const setItem = ( id, values ) => {
		const next = { ...all };
		const clean = Object.fromEntries( Object.entries( values ).filter( ( [ , v ] ) => v !== '' && v !== 0 && v !== undefined && ! ( Array.isArray( v ) && ! v.length ) ) );
		if ( Object.keys( clean ).length ) {
			next[ id ] = clean;
		} else {
			delete next[ id ];
		}
		onOverrides( next );
	};

	const index = selected ? ids.indexOf( selected ) : -1;
	const edited = ids.filter( ( id ) => all[ id ] ).length;

	return (
		<div className="mbwp-media">
			<div className="mbwp-media__head">
				<Button variant="secondary" onClick={ add } icon="plus-alt2" __next40pxDefaultSize>
					{ __( 'Add images or videos', 'castle-media-boxes' ) }
				</Button>
			</div>
			{ ids.length === 0 ? (
				<p className="mbwp-help">{ __( 'Pick images from the media library. Give them a Media category there to use it as a filter.', 'castle-media-boxes' ) }</p>
			) : (
				<>
					<p className="mbwp-help">
						{ sprintf( __( '%d items. Drag to change the order, or select one to edit it.', 'castle-media-boxes' ), ids.length ) }
						{ edited > 0 && ' ' + sprintf( __( '%d edited.', 'castle-media-boxes' ), edited ) }
					</p>
					<ul className="mbwp-media__list">
						{ ids.map( ( id, i ) => {
							const t = media[ id ];
							const name = all[ id ]?.title || t?.title || `#${ id }`;
							return (
								<li
									key={ id }
									className={ [ dragging === i && 'is-dragging', selected === id && 'is-selected' ].filter( Boolean ).join( ' ' ) || undefined }
									draggable
									onDragStart={ () => setDragging( i ) }
									onDragEnd={ () => setDragging( null ) }
									onDragOver={ ( e ) => e.preventDefault() }
									onDrop={ () => {
										move( dragging, i );
										setDragging( null );
									} }
								>
									<button
										type="button"
										className="mbwp-media__tile"
										ref={ ( el ) => ( tiles.current[ id ] = el ) }
										aria-pressed={ selected === id }
										aria-label={ sprintf( __( 'Edit %1$s (%2$d of %3$d)', 'castle-media-boxes' ), name, i + 1, ids.length ) }
										onClick={ () => setSelected( selected === id ? null : id ) }
									>
										{ t?.url ? <img src={ t.url } alt="" /> : <span className="mbwp-media__ph" /> }
										{ t?.video && <span className="mbwp-media__video" aria-hidden="true" /> }
										{ all[ id ] && <span className="mbwp-media__edited" aria-hidden="true" /> }
									</button>
								</li>
							);
						} ) }
					</ul>
				</>
			) }
			{ selected && index >= 0 && (
				<ItemPanel
					key={ selected }
					id={ selected }
					info={ media[ selected ] }
					values={ all[ selected ] || {} }
					position={ [ index + 1, ids.length ] }
					linkMode={ linkMode }
					onChange={ ( values ) => setItem( selected, values ) }
					onSaved={ patchMedia }
					onMove={ ( step ) => {
						move( index, index + step );
						requestAnimationFrame( () => tiles.current[ selected ]?.focus() );
					} }
					onRemove={ () => {
						const nextFocus = ids[ index + 1 ] ?? ids[ index - 1 ];
						remove( selected );
						requestAnimationFrame( () => tiles.current[ nextFocus ]?.focus() );
					} }
					onClose={ () => {
						setSelected( null );
						requestAnimationFrame( () => tiles.current[ selected ]?.focus() );
					} }
				/>
			) }
		</div>
	);
}

// ---------------------------------------------------------------- one item

function ItemPanel( {
	id, info, values, position, linkMode, onChange, onSaved, onMove, onRemove, onClose,
} ) {
	const set = ( key, v ) => onChange( { ...values, [ key ]: v } );
	const panel = useRef();

	useEffect( () => {
		panel.current?.querySelector( 'input' )?.focus();
	}, [] );

	const linkHelp = {
		lightbox: __( 'The button goes here; the image still opens the lightbox.', 'castle-media-boxes' ),
		link: __( 'The image and title open this address instead of the attachment page.', 'castle-media-boxes' ),
		none: __( 'The button goes here.', 'castle-media-boxes' ),
	}[ linkMode ];

	return (
		<section
			className="mbwp-item"
			ref={ panel }
			aria-label={ __( 'Edit item', 'castle-media-boxes' ) }
			onKeyDown={ ( e ) => {
				if ( e.key === 'Escape' ) {
					e.stopPropagation();
					onClose();
				}
			} }
		>
			<div className="mbwp-item__head">
				{ info?.url ? <img src={ info.url } alt="" /> : <span className="mbwp-media__ph" /> }
				<div className="mbwp-item__name">
					<strong>{ info?.title || `#${ id }` }</strong>
					<span>{ sprintf( __( 'Item %1$d of %2$d', 'castle-media-boxes' ), position[ 0 ], position[ 1 ] ) }</span>
				</div>
				<Button icon="arrow-left-alt2" size="compact" label={ __( 'Move earlier', 'castle-media-boxes' ) } disabled={ position[ 0 ] === 1 } accessibleWhenDisabled onClick={ () => onMove( -1 ) } />
				<Button icon="arrow-right-alt2" size="compact" label={ __( 'Move later', 'castle-media-boxes' ) } disabled={ position[ 0 ] === position[ 1 ] } accessibleWhenDisabled onClick={ () => onMove( 1 ) } />
				<Button icon="no-alt" size="compact" label={ __( 'Close', 'castle-media-boxes' ) } onClick={ onClose } />
			</div>

			<p className="mbwp-help">{ __( 'Changes apply to this grid only. Empty fields use the media library.', 'castle-media-boxes' ) }</p>

			<TextControl { ...common } label={ __( 'Title', 'castle-media-boxes' ) } value={ values.title || '' } placeholder={ info?.title || '' } onChange={ ( v ) => set( 'title', v ) } />
			<TextareaControl { ...common } label={ __( 'Text', 'castle-media-boxes' ) } rows={ 2 } value={ values.text || '' } placeholder={ info?.caption || __( 'The image caption', 'castle-media-boxes' ) } onChange={ ( v ) => set( 'text', v ) } />
			<AltField
				id={ id }
				info={ info }
				onSaved={ onSaved }
			/>
			<TextControl { ...common } type="url" label={ __( 'Link to', 'castle-media-boxes' ) } help={ linkHelp } value={ values.link || '' } placeholder="https://" onChange={ ( v ) => set( 'link', v ) } />

			<div className="mbwp-item__foot">
				<Button variant="tertiary" disabled={ ! Object.keys( values ).length } accessibleWhenDisabled onClick={ () => onChange( {} ) }>
					{ __( 'Undo changes to this item', 'castle-media-boxes' ) }
				</Button>
				<Button variant="tertiary" isDestructive onClick={ onRemove }>
					{ __( 'Remove from grid', 'castle-media-boxes' ) }
				</Button>
			</div>
		</section>
	);
}
