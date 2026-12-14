import {
  createAnchorPositioning,
  type CreateAnchorPositioningOptions,
  type CreateAnchorPositioningReturn,
} from '../../internals/createAnchorPositioning.svelte.js';

/**
 * Positioning path for the Navigation Menu.
 */
export function createNavigationMenuAnchorPositioning(
  options: CreateAnchorPositioningOptions,
): CreateAnchorPositioningReturn {
  return createAnchorPositioning(options);
}
