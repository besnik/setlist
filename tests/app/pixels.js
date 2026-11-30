// Tolerance for pixel checks in the e2e tests (tests/app/e2e). The browser decides the
// exact value of a scroll position or a measured offset (rounding, fractional row
// heights, a page that gets shorter), so a test compares it with `expectNear`, never with
// an exact `toBe`. Tune the tolerance here, in one place.

import { expect } from '@playwright/test';

/** The largest difference in pixels that still counts as the same position. */
export const PIXEL_TOLERANCE = 2;

/**
 * Checks that two measured pixel values are within `PIXEL_TOLERANCE` of each other.
 */
export function expectNear(actual, expected, message) {
  expect(Math.abs(actual - expected), `${message ?? 'value'}: ${actual} px, expected ${expected} px (±${PIXEL_TOLERANCE})`)
    .toBeLessThanOrEqual(PIXEL_TOLERANCE);
}
