// Swipe (product spec play-mode.md, Swipe): a finger (or a pen) moved sideways across
// the screen and lifted. Pointer events of type touch and pen only: a mouse drag is not
// a swipe (a laptop has the arrow keys). The move is measured from where the finger
// touched to where it was lifted; it counts only when it is at least SWIPE_MIN_PX
// sideways and more sideways than up or down. A second finger on the screen (a pinch)
// cancels it, and so does a move the browser takes over (pointercancel: it scrolls).
// A move that starts inside `ignore` (e.g. the bars) is not a swipe.
//
// The screen gives the swipe area `touch-action: pan-y pinch-zoom` in its styles:
// without it the browser takes every sideways move too and ends it with pointercancel.
// Vertical scrolling and pinch zoom stay the browser's.

/** The shortest swipe, in CSS px sideways (CEO, 2026-11-29). */
export const SWIPE_MIN_PX = 60;

/**
 * Which way a move went, or null when it is not a swipe.
 * @param {number} dx sideways distance in px, negative to the left
 * @param {number} dy distance up or down in px
 * @returns {'left' | 'right' | null}
 */
export function swipeDirection(dx, dy) {
  if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) <= Math.abs(dy)) return null;
  return dx < 0 ? 'left' : 'right';
}

/**
 * Listens for swipes on `root`.
 * @param {EventTarget} root
 * @param {{ left: () => void, right: () => void, ignore?: string }} options
 *   left: a swipe to the left (the finger moves from right to left); right: to the
 *   right; ignore: a selector of the parts where a move does not start a swipe
 * @returns {() => void} stops listening
 */
export function onSwipe(root, { left, right, ignore }) {
  const down = new Map(); // the touch and pen pointers on the screen: id → pointer type
  /** @type {{ id: number, x: number, y: number } | null} */
  let start = null; // the swipe being made; null when there is none

  const listeners = {
    pointerdown(event) {
      if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
      // The primary pointer is the first one of its type with no other of that type on
      // the screen: a lift that never reached `root` (its element was rendered away) is
      // not counted any more. A pen is primary even while a finger is down, so it clears
      // only pens (and a finger only fingers).
      if (event.isPrimary) {
        for (const [id, type] of down) if (type === event.pointerType) down.delete(id);
      }
      down.set(event.pointerId, event.pointerType);
      const ignored = ignore && event.target?.closest?.(ignore);
      // Only a lone first finger starts a swipe; another one cancels it.
      start = down.size === 1 && !ignored ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
    },
    pointerup(event) {
      down.delete(event.pointerId);
      if (start?.id !== event.pointerId) return;
      const direction = swipeDirection(event.clientX - start.x, event.clientY - start.y);
      start = null;
      if (direction === 'left') left();
      if (direction === 'right') right();
    },
    pointercancel(event) {
      down.delete(event.pointerId);
      if (start?.id === event.pointerId) start = null;
    },
  };

  for (const [type, listener] of Object.entries(listeners)) root.addEventListener(type, listener);
  return () => {
    for (const [type, listener] of Object.entries(listeners)) root.removeEventListener(type, listener);
  };
}
