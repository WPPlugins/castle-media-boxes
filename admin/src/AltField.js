import apiFetch from '@wordpress/api-fetch';
import { Notice, TextareaControl } from '@wordpress/components';
import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

const common = { __nextHasNoMarginBottom: true };

/**
 * The image's alt text, which lives in the media library (SPEC 8.10): saved when the field loses focus.
 */
export function AltField( {
	id,
	info,
	onSaved,
} ) {
	const [ value, setValue ] = useState( info?.alt || '' );
	// `state`: '', 'saving' or 'saved'.
	const [ state, setState ] = useState( '' );
	const [ error, setError ] = useState( '' );
	const saved = useRef( info?.alt || '' );

	useEffect( () => {
		if ( info && info.alt !== saved.current && state === '' ) {
			saved.current = info.alt || '';
			setValue( info.alt || '' );
		}
	}, [ info?.alt ] ); // eslint-disable-line react-hooks/exhaustive-deps

	if ( ! info?.image ) {
		return null;
	}

	const save = async () => {
		if ( value.trim() === saved.current ) {
			return;
		}
		setState( 'saving' );
		setError( '' );
		try {
			await apiFetch( { path: `/wp/v2/media/${ id }`, method: 'POST', data: { alt_text: value.trim() } } );
			saved.current = value.trim();
			onSaved( id, { alt: saved.current } );
			setState( 'saved' );
		} catch ( e ) {
			setError( e.message );
			setState( '' );
		}
	};

	return (
		<div className="mbwp-alt">
			<TextareaControl
				{ ...common }
				label={ __( 'Alt text', 'castle-media-boxes' ) }
				help={
					state === 'saved'
						? __( 'Saved to the media library.', 'castle-media-boxes' )
						: __( 'What the picture shows, for screen readers and search engines. Saved to the media library, so it is the same everywhere on the site.', 'castle-media-boxes' )
				}
				rows={ 2 }
				value={ value }
				onChange={ ( v ) => {
					setValue( v );
					setState( '' );
				} }
				onBlur={ save }
			/>
			{ error && (
				<Notice status="error" onRemove={ () => setError( '' ) }>
					{ error }
				</Notice>
			) }
		</div>
	);
}
