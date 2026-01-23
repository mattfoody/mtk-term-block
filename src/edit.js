/**
 * Retrieves the translation of text.
 *
 * @see https://developer.wordpress.org/block-editor/reference-guides/packages/packages-i18n/
 */
import { __ } from '@wordpress/i18n';

/**
 * React hook that is used to mark the block wrapper element.
 * It provides all the necessary props like the class name.
 *
 * @see https://developer.wordpress.org/block-editor/reference-guides/packages/packages-block-editor/#useblockprops
 */
import { useBlockProps, InspectorControls } from '@wordpress/block-editor';
import { PanelBody, SelectControl, ToggleControl, RangeControl, FormTokenField } from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import ServerSideRender from '@wordpress/server-side-render';

/**
 * Lets webpack process CSS, SASS or SCSS files referenced in JavaScript files.
 * Those files can contain any CSS code that gets applied to the editor.
 *
 * @see https://www.npmjs.com/package/@wordpress/scripts#using-css
 */
import './editor.scss';

/**
 * The edit function describes the structure of your block in the context of the
 * editor. This represents what the editor will render when the block is used.
 *
 * @see https://developer.wordpress.org/block-editor/reference-guides/block-api/block-edit-save/#edit
 *
 * @param {Object} props Block props.
 * @return {Element} Element to render.
 */
export default function Edit( { attributes, setAttributes } ) {
	const { 
		taxonomy, 
		showEmpty, 
		includeTerms, 
		excludeTerms, 
		columns,
		columnsDesktop,
		columnsTablet,
		columnsMobile,
		showImage, 
		showTitle, 
		showCount,
		parentTerm,
		useQueriedParent,
		orderBy,
		order
	} = attributes;

	// Use responsive columns if set, otherwise fall back to columns
	const desktopCols = columnsDesktop !== undefined ? columnsDesktop : columns;
	const tabletCols = columnsTablet !== undefined ? columnsTablet : ( columnsDesktop !== undefined ? columnsDesktop : columns );
	const mobileCols = columnsMobile !== undefined ? columnsMobile : 1;

	// Get all taxonomies
	const taxonomies = useSelect( ( select ) => {
		const taxonomiesData = select( 'core' ).getTaxonomies( { per_page: -1 } );
		return taxonomiesData || [];
	}, [] );

	// Get terms for selected taxonomy - always get all terms for include/exclude to work properly
	const terms = useSelect( ( select ) => {
		if ( ! taxonomy ) {
			return [];
		}
		// Fetch all terms including empty ones (0 = show empty terms)
		const termsData = select( 'core' ).getEntityRecords( 'taxonomy', taxonomy, {
			per_page: 100,
			hide_empty: 0,
		} );
		return termsData || [];
	}, [ taxonomy ] );

	// Convert taxonomies to options
	const taxonomyOptions = [
		{ label: __( 'Select a taxonomy', 'mtk-term-block' ), value: '' },
		...taxonomies.map( ( tax ) => ( {
			label: tax.name,
			value: tax.slug,
		} ) ),
	];


	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Term Settings', 'mtk-term-block' ) }>
					<SelectControl
						label={ __( 'Taxonomy', 'mtk-term-block' ) }
						value={ taxonomy }
						options={ taxonomyOptions }
						onChange={ ( value ) => setAttributes( { taxonomy: value } ) }
					/>

					{ taxonomy && (
						<>
							<ToggleControl
								label={ __( 'Use currently queried term as parent', 'mtk-term-block' ) }
								checked={ useQueriedParent }
								onChange={ ( value ) => setAttributes( { useQueriedParent: value } ) }
								help={ __( 'Use the currently queried term (archive page) as the parent term.', 'mtk-term-block' ) }
							/>

							{ ! useQueriedParent && (
								<FormTokenField
									label={ __( 'Parent Term', 'mtk-term-block' ) }
									value={ ( () => {
										if ( parentTerm === undefined || parentTerm === -1 ) {
											return [];
										}
										if ( parentTerm === 0 ) {
											return [ __( 'Terms without Parent', 'mtk-term-block' ) ];
										}
										const term = terms.find( ( t ) => t.id === parentTerm );
										return term ? [ term.name ] : [];
									} )() }
									suggestions={ [
										__( 'Terms without Parent', 'mtk-term-block' ),
										...( terms && terms.length > 0 ? terms.map( ( term ) => term.name ).filter( Boolean ) : [] ),
									] }
									onChange={ ( tokens ) => {
										if ( tokens.length === 0 ) {
											setAttributes( { parentTerm: -1 } );
										} else {
											// Only use the last selected token (FormTokenField allows multiple but we only want one parent)
											const lastToken = tokens[ tokens.length - 1 ];
											let newParentTerm = -1;
											
											if ( lastToken === __( 'Terms without Parent', 'mtk-term-block' ) ) {
												newParentTerm = 0;
											} else {
												const term = terms.find( ( t ) => t.name === lastToken );
												if ( term ) {
													newParentTerm = term.id;
												}
											}
											
											setAttributes( { parentTerm: newParentTerm } );
										}
									} }
									help={ __( 'Select a parent term to show only its children. Select "Terms without Parent" for top-level terms only. Leave empty to show all terms. Only one parent can be selected at a time.', 'mtk-term-block' ) }
								/>
							) }

							<FormTokenField
								label={ __( 'Include Terms', 'mtk-term-block' ) }
								value={ includeTerms.map( ( id ) => {
									const term = terms.find( ( t ) => t && t.id && t.id.toString() === id.toString() );
									return term ? term.name : '';
								} ).filter( Boolean ) }
								suggestions={ terms && terms.length > 0 ? terms.map( ( term ) => term.name ).filter( Boolean ) : [] }
								onChange={ ( tokens ) => {
									const selectedIds = tokens
										.map( ( token ) => {
											const term = terms.find( ( t ) => t.name === token );
											return term ? term.id.toString() : null;
										} )
										.filter( Boolean );
									setAttributes( { includeTerms: selectedIds } );
								} }
								help={ __( 'Select specific terms to include. Leave empty to show all.', 'mtk-term-block' ) }
							/>

							<FormTokenField
								label={ __( 'Exclude Terms', 'mtk-term-block' ) }
								value={ excludeTerms.map( ( id ) => {
									const term = terms.find( ( t ) => t && t.id && t.id.toString() === id.toString() );
									return term ? term.name : '';
								} ).filter( Boolean ) }
								suggestions={ terms && terms.length > 0 ? terms.map( ( term ) => term.name ).filter( Boolean ) : [] }
								onChange={ ( tokens ) => {
									const selectedIds = tokens
										.map( ( token ) => {
											const term = terms.find( ( t ) => t.name === token );
											return term ? term.id.toString() : null;
										} )
										.filter( Boolean );
									setAttributes( { excludeTerms: selectedIds } );
								} }
								help={ __( 'Select terms to exclude from display.', 'mtk-term-block' ) }
							/>

							<ToggleControl
								label={ __( 'Show Empty Terms', 'mtk-term-block' ) }
								checked={ showEmpty }
								onChange={ ( value ) => setAttributes( { showEmpty: value } ) }
								help={ __( 'Include terms that have no posts assigned to them.', 'mtk-term-block' ) }
							/>
						</>
					) }
				</PanelBody>

				<PanelBody title={ __( 'Order', 'mtk-term-block' ) }>
					<SelectControl
						label={ __( 'Order By', 'mtk-term-block' ) }
						value={ orderBy || 'name' }
						options={ [
							{ label: __( 'Name', 'mtk-term-block' ), value: 'name' },
							{ label: __( 'Count', 'mtk-term-block' ), value: 'count' },
							{ label: __( 'Slug', 'mtk-term-block' ), value: 'slug' },
							{ label: __( 'Term ID', 'mtk-term-block' ), value: 'term_id' },
							{ label: __( 'Term Group', 'mtk-term-block' ), value: 'term_group' },
							{ label: __( 'None', 'mtk-term-block' ), value: 'none' },
						] }
						onChange={ ( value ) => setAttributes( { orderBy: value } ) }
					/>

					<SelectControl
						label={ __( 'Order', 'mtk-term-block' ) }
						value={ order || 'ASC' }
						options={ [
							{ label: __( 'Ascending (A-Z)', 'mtk-term-block' ), value: 'ASC' },
							{ label: __( 'Descending (Z-A)', 'mtk-term-block' ), value: 'DESC' },
						] }
						onChange={ ( value ) => setAttributes( { order: value } ) }
					/>
				</PanelBody>

				<PanelBody title={ __( 'Display Options', 'mtk-term-block' ) } initialOpen={ true }>
					<RangeControl
						label={ __( 'Columns (Desktop)', 'mtk-term-block' ) }
						value={ desktopCols }
						onChange={ ( value ) => setAttributes( { columnsDesktop: value, columns: value } ) }
						min={ 1 }
						max={ 10 }
						help={ __( 'Number of columns on desktop screens (1024px and above)', 'mtk-term-block' ) }
					/>

					<RangeControl
						label={ __( 'Columns (Tablet)', 'mtk-term-block' ) }
						value={ tabletCols }
						onChange={ ( value ) => setAttributes( { columnsTablet: value } ) }
						min={ 1 }
						max={ 10 }
						help={ __( 'Number of columns on tablet screens (481px - 1023px)', 'mtk-term-block' ) }
					/>

					<RangeControl
						label={ __( 'Columns (Mobile)', 'mtk-term-block' ) }
						value={ mobileCols }
						onChange={ ( value ) => setAttributes( { columnsMobile: value } ) }
						min={ 1 }
						max={ 10 }
						help={ __( 'Number of columns on mobile screens (up to 480px)', 'mtk-term-block' ) }
					/>

					<ToggleControl
						label={ __( 'Show Image', 'mtk-term-block' ) }
						checked={ showImage }
						onChange={ ( value ) => setAttributes( { showImage: value } ) }
					/>

					<ToggleControl
						label={ __( 'Show Title', 'mtk-term-block' ) }
						checked={ showTitle }
						onChange={ ( value ) => setAttributes( { showTitle: value } ) }
					/>

					<ToggleControl
						label={ __( 'Show Term Count', 'mtk-term-block' ) }
						checked={ showCount }
						onChange={ ( value ) => setAttributes( { showCount: value } ) }
					/>
				</PanelBody>
			</InspectorControls>

			<div { ...useBlockProps() }>
				{ ! taxonomy ? (
					<p className="mtk-term-block-placeholder">
						{ __( 'Please select a taxonomy from the block settings.', 'mtk-term-block' ) }
					</p>
				) : (
					<ServerSideRender
						block="create-block/mtk-term-block"
						attributes={ attributes }
					/>
				) }
			</div>
		</>
	);
}
