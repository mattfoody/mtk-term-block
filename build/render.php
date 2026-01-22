<?php
/**
 * @see https://github.com/WordPress/gutenberg/blob/trunk/docs/reference-guides/block-api/block-metadata.md#render
 *
 * @var array    $attributes         The block attributes.
 * @var string   $content            The block default content.
 * @var WP_Block $block              The block instance.
 */

$taxonomy         = isset( $attributes['taxonomy'] ) ? $attributes['taxonomy'] : '';
$show_empty       = isset( $attributes['showEmpty'] ) ? $attributes['showEmpty'] : false;
$include_terms    = isset( $attributes['includeTerms'] ) ? array_map( 'intval', $attributes['includeTerms'] ) : array();
$exclude_terms    = isset( $attributes['excludeTerms'] ) ? array_map( 'intval', $attributes['excludeTerms'] ) : array();
$columns          = isset( $attributes['columns'] ) ? absint( $attributes['columns'] ) : 3;
$columns_desktop  = isset( $attributes['columnsDesktop'] ) ? absint( $attributes['columnsDesktop'] ) : $columns;
$columns_tablet   = isset( $attributes['columnsTablet'] ) ? absint( $attributes['columnsTablet'] ) : ( isset( $attributes['columnsDesktop'] ) ? $columns_desktop : $columns );
$columns_mobile   = isset( $attributes['columnsMobile'] ) ? absint( $attributes['columnsMobile'] ) : 1;
$show_image       = isset( $attributes['showImage'] ) ? $attributes['showImage'] : true;
$show_title       = isset( $attributes['showTitle'] ) ? $attributes['showTitle'] : true;
$show_count       = isset( $attributes['showCount'] ) ? $attributes['showCount'] : true;

if ( empty( $taxonomy ) || ! taxonomy_exists( $taxonomy ) ) {
	return;
}

$args = array(
	'taxonomy'   => $taxonomy,
	'hide_empty' => ! $show_empty,
);

// If include terms is set, use it; otherwise, if exclude terms is set, exclude them
if ( ! empty( $include_terms ) ) {
	$args['include'] = $include_terms;
} elseif ( ! empty( $exclude_terms ) ) {
	$args['exclude'] = $exclude_terms;
}

$terms = get_terms( $args );

if ( is_wp_error( $terms ) || empty( $terms ) ) {
	return;
}

$grid_classes = array(
	'mtk-term-grid',
	'mtk-term-grid--columns-desktop-' . $columns_desktop,
	'mtk-term-grid--columns-tablet-' . $columns_tablet,
	'mtk-term-grid--columns-mobile-' . $columns_mobile,
);

$wrapper_attributes = get_block_wrapper_attributes(
	array(
		'class' => implode( ' ', $grid_classes ),
	)
);
?>

<div <?php echo $wrapper_attributes; ?>>
	<?php foreach ( $terms as $term ) : ?>
		<?php
		$term_link = get_term_link( $term );
		if ( is_wp_error( $term_link ) ) {
			$term_link = '#';
		}
		?>
		<div class="mtk-term-item">
			<a href="<?php echo esc_url( $term_link ); ?>" class="mtk-term-link">
				<?php if ( $show_image ) : ?>
					<?php
					$term_image_id = get_term_meta( $term->term_id, 'term_image', true );
					if ( empty( $term_image_id ) ) {
						// Try WooCommerce product category image if available
						$term_image_id = get_term_meta( $term->term_id, 'thumbnail_id', true );
					}
					// Try ACF field if available
					if ( empty( $term_image_id ) && function_exists( 'get_field' ) ) {
						$term_image_id = get_field( 'image', $taxonomy . '_' . $term->term_id );
						if ( is_array( $term_image_id ) && isset( $term_image_id['ID'] ) ) {
							$term_image_id = $term_image_id['ID'];
						}
					}
					?>
					<div class="mtk-term-image">
						<?php if ( $term_image_id ) : ?>
							<?php echo wp_get_attachment_image( $term_image_id, 'medium', false, array( 'alt' => $term->name ) ); ?>
						<?php else : ?>
							<div class="mtk-term-image-placeholder">
								<span class="dashicons dashicons-category"></span>
							</div>
						<?php endif; ?>
					</div>
				<?php endif; ?>

				<?php if ( $show_title || $show_count ) : ?>
					<div class="mtk-term-content">
						<?php if ( $show_title ) : ?>
							<h3 class="mtk-term-title"><?php echo esc_html( $term->name ); ?></h3>
						<?php endif; ?>

						<?php if ( $show_count ) : ?>
							<span class="mtk-term-count">
								<?php
								printf(
									/* translators: %d: term count */
									_n( '%d item', '%d items', $term->count, 'mtk-term-block' ),
									$term->count
								);
								?>
							</span>
						<?php endif; ?>
					</div>
				<?php endif; ?>
			</a>
		</div>
	<?php endforeach; ?>
</div>
