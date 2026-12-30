import { PanelBody } from '@wordpress/components';
import { useState } from '@wordpress/element';

// A section that opens and closes (SPEC 8.4). Whether it is open is remembered per browser, for every grid.
export default function Fold( { id, title, initialOpen = false, children } ) {
	const key = `mbwp-fold-${ id }`;
	const [ open, setOpen ] = useState( () => {
		try {
			const v = window.localStorage.getItem( key );
			return v === null ? initialOpen : v === '1';
		} catch ( e ) {
			return initialOpen;
		}
	} );
	return (
		<PanelBody
			className="mbwp-fold"
			title={ title }
			opened={ open }
			onToggle={ () => {
				const next = ! open;
				setOpen( next );
				try {
					window.localStorage.setItem( key, next ? '1' : '0' );
				} catch ( e ) {}
			} }
		>
			<div className="mbwp-section__body">{ children }</div>
		</PanelBody>
	);
}
