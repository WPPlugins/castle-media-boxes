import { Button } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

export default function CopyButton( { text } ) {
	const [ copied, setCopied ] = useState( false );
	const copy = () => {
		window.navigator.clipboard?.writeText( text ).then( () => {
			setCopied( true );
			setTimeout( () => setCopied( false ), 1500 );
		} );
	};
	return (
		<Button variant="secondary" size="small" onClick={ copy }>
			{ copied ? __( 'Copied', 'castle-media-boxes' ) : __( 'Copy', 'castle-media-boxes' ) }
		</Button>
	);
}
