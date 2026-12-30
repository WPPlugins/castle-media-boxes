import apiFetch from '@wordpress/api-fetch';
import { BlockControls, InspectorControls, useBlockProps } from '@wordpress/block-editor';
import { registerBlockType } from '@wordpress/blocks';
import {
	Button,
	Disabled,
	ExternalLink,
	PanelBody,
	Placeholder,
	SelectControl,
	Spinner,
	ToolbarButton,
	ToolbarGroup,
} from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import ServerSideRender from '@wordpress/server-side-render';
import metadata from '../block.json';

import './editor.scss';

// The panel address comes from PHP (Block::register, window.mbwpBlock).
const adminUrl = ( grid ) => {
	const url = new URL( window.mbwpBlock?.adminUrl || 'admin.php?page=media-boxes', window.location.href );
	if ( grid ) {
		url.searchParams.set( 'grid', String( grid ) );
	}
	return url.toString();
};

// Grids are loaded once per editor session and shared by every Media Boxes block.
let gridsPromise = null;
const loadGrids = ( force = false ) => {
	if ( ! gridsPromise || force ) {
		gridsPromise = apiFetch( { path: '/mediaboxes/v1/grids' } );
	}
	return gridsPromise;
};

function useGrids() {
	const [ state, setState ] = useState( { grids: null, error: null } );
	const reload = ( force ) =>
		loadGrids( force )
			.then( ( grids ) => setState( { grids, error: null } ) )
			.catch( ( error ) => setState( { grids: [], error } ) );
	useEffect( () => {
		reload( false );
	}, [] );
	return { ...state, reload: () => reload( true ) };
}

function GridSelect( { grids, value, onChange, hideLabel } ) {
	return (
		<SelectControl
			__nextHasNoMarginBottom
			__next40pxDefaultSize
			label={ __( 'Grid', 'castle-media-boxes' ) }
			hideLabelFromVision={ hideLabel }
			value={ String( value || '' ) }
			options={ [
				{ value: '', label: __( 'Choose a grid…', 'castle-media-boxes' ) },
				...grids.map( ( g ) => ( { value: String( g.id ), label: g.title || `#${ g.id }` } ) ),
			] }
			onChange={ ( v ) => onChange( Number( v ) || 0 ) }
		/>
	);
}

function Edit( { attributes, setAttributes } ) {
	const { gridId, theme } = attributes;
	const { grids, error, reload } = useGrids();
	const [ version, setVersion ] = useState( 0 );
	const blockProps = useBlockProps();
	const refresh = () => {
		reload();
		setVersion( ( v ) => v + 1 );
	};

	if ( grids === null ) {
		return (
			<div { ...blockProps }>
				<Placeholder icon="grid-view" label={ __( 'Media Boxes', 'castle-media-boxes' ) }>
					<Spinner />
				</Placeholder>
			</div>
		);
	}

	// The grids API needs the plugin's capability (administrators by default).
	if ( error?.data?.status === 403 || error?.code === 'rest_forbidden' ) {
		return (
			<div { ...blockProps }>
				<Placeholder icon="grid-view" label={ __( 'Media Boxes', 'castle-media-boxes' ) }>
					{ gridId
						? __( 'This grid is shown on the page. Only administrators can choose or edit grids.', 'castle-media-boxes' )
						: __( 'Only administrators can choose a grid. Ask one to set up this block.', 'castle-media-boxes' ) }
				</Placeholder>
			</div>
		);
	}

	const current = grids.find( ( g ) => g.id === gridId );

	if ( ! gridId || ! current ) {
		return (
			<div { ...blockProps }>
				<Placeholder
					icon="grid-view"
					label={ __( 'Media Boxes', 'castle-media-boxes' ) }
					instructions={
						grids.length
							? __( 'Choose the grid to show here. Grids are built in Media Boxes, in the admin menu.', 'castle-media-boxes' )
							: __( 'You have no grids yet. Create one, then come back and refresh.', 'castle-media-boxes' )
					}
				>
					<div className="mbwp-block-pick">
						{ grids.length > 0 && <GridSelect grids={ grids } value={ gridId } onChange={ ( v ) => setAttributes( { gridId: v } ) } hideLabel /> }
						<Button variant={ grids.length ? 'secondary' : 'primary' } href={ adminUrl( 'new' ) } target="_blank" __next40pxDefaultSize>
							{ __( 'Create a grid', 'castle-media-boxes' ) }
						</Button>
						<Button variant="tertiary" icon="update" onClick={ refresh } label={ __( 'Refresh the list', 'castle-media-boxes' ) } __next40pxDefaultSize />
					</div>
					{ gridId > 0 && ! current && <p>{ __( 'The grid this block used no longer exists. Choose another one.', 'castle-media-boxes' ) }</p> }
				</Placeholder>
			</div>
		);
	}

	return (
		<>
			<BlockControls>
				<ToolbarGroup>
					<ToolbarButton icon="edit" label={ __( 'Edit grid', 'castle-media-boxes' ) } href={ adminUrl( gridId ) } target="_blank" />
					<ToolbarButton icon="update" label={ __( 'Refresh preview', 'castle-media-boxes' ) } onClick={ refresh } />
				</ToolbarGroup>
			</BlockControls>
			<InspectorControls>
				<PanelBody title={ __( 'Grid', 'castle-media-boxes' ) }>
					<GridSelect grids={ grids } value={ gridId } onChange={ ( v ) => setAttributes( { gridId: v } ) } />
					<p>
						<ExternalLink href={ adminUrl( gridId ) }>{ __( 'Edit this grid', 'castle-media-boxes' ) }</ExternalLink>
					</p>
					<p className="components-base-control__help">
						{ __( 'Changes to a grid show on every page that uses it. After editing it, refresh the preview from the block toolbar.', 'castle-media-boxes' ) }
					</p>
					<SelectControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Colors on this page', 'castle-media-boxes' ) }
						value={ theme }
						options={ [
							{ value: '', label: __( 'As set in the grid', 'castle-media-boxes' ) },
							{ value: 'light', label: __( 'Light', 'castle-media-boxes' ) },
							{ value: 'dark', label: __( 'Dark', 'castle-media-boxes' ) },
							{ value: 'auto', label: __( "Follow the visitor's device", 'castle-media-boxes' ) },
						] }
						onChange={ ( v ) => setAttributes( { theme: v } ) }
					/>
				</PanelBody>
			</InspectorControls>
			<div { ...blockProps }>
				<Disabled>
					<ServerSideRender key={ version } block={ metadata.name } attributes={ { gridId, theme } } skipBlockSupportAttributes />
				</Disabled>
			</div>
		</>
	);
}

registerBlockType( metadata.name, {
	edit: Edit,
	save: () => null,
} );
