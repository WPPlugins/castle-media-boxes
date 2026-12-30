<?php
/**
 * A source turns a grid's `source` settings into engine item data (the renderItem shape of the engine SPEC,
 * section 5). Sources never return HTML: Renderer prints and escapes everything.
 *
 * @package CastlePlugins\MediaBoxes
 */

namespace CastlePlugins\MediaBoxes\Sources;

use CastlePlugins\MediaBoxes\Grid;

defined( 'ABSPATH' ) || exit;

interface Source {

	/**
	 * Items from position $offset, at most $count of them, and how many the source has in all (SPEC 4.2).
	 * Positions count what the query returns; an item that cannot be shown (no image) is skipped, so a page can hold
	 * fewer than $count items.
	 *
	 * @return array{items: array<int, array>, total: int}
	 */
	public function page( array $source, Grid $grid, int $offset, int $count ): array;
}
