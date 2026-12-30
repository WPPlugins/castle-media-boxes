import { Dashicon } from '@wordpress/components';

/**
 * A small drawing of the lightbox that follows its settings (SPEC 8.7): counter, the buttons in the top bar, the
 * caption under the photo and the thumbnail strip.
 */
export default function LightboxSketch( { lb, image } ) {
	const buttons = [
		[ 'zoom', 'search' ],
		[ 'slideshow', 'controls-play' ],
		[ 'fullscreen', 'fullscreen-alt' ],
		[ 'download', 'download' ],
		[ 'share', 'share' ],
	].filter( ( [ key ] ) => ( key === 'slideshow' ? lb.slideshow?.enabled : lb[ key ] ) );
	return (
		<div className="mbwp-lbs" aria-hidden="true">
			<div className="mbwp-lbs__bar">
				<span className="mbwp-lbs__counter">{ lb.counter ? '3 / 12' : '' }</span>
				<span className="mbwp-lbs__buttons">
					{ buttons.map( ( [ key, icon ] ) => (
						<Dashicon key={ key } icon={ icon } />
					) ) }
					<Dashicon icon="no-alt" />
				</span>
			</div>
			<div className="mbwp-lbs__stage">
				<Dashicon className="mbwp-lbs__arrow" icon="arrow-left-alt2" />
				<span className="mbwp-lbs__photo" style={ image ? { backgroundImage: `url("${ image }")` } : undefined } />
				<Dashicon className="mbwp-lbs__arrow" icon="arrow-right-alt2" />
			</div>
			<div className="mbwp-lbs__caption">{ lb.captions && <i /> }</div>
			{ lb.thumbnails && (
				<div className="mbwp-lbs__thumbs">
					{ Array.from( { length: 6 }, ( _, i ) => (
						<i key={ i } className={ i === 2 ? 'is-on' : undefined } style={ image ? { backgroundImage: `url("${ image }")` } : undefined } />
					) ) }
				</div>
			) }
		</div>
	);
}
