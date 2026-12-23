// Side effects of a menu (product spec import-export.md, "The More menu"; design
// guidelines, "Components (M8)", Menu): opens a menu built by components/menu.js
// below its button and resolves with the chosen item's value, or null when it was
// closed without a choice. Like ui/dialogs.js, and built on the same native <dialog>:
//
// - Opened as a modal with a clear backdrop, so a tap outside the menu reaches the
//   backdrop only: it closes the menu and does nothing else. The page stays visible.
// - Placed in the page (absolute, its right edge on the button's, 4 px below it), so
//   it scrolls away with the page header; placed again when the window is resized.
// - Keys: the focus starts on the first item (autofocus); the up and down arrows move
//   between the items (from the last to the first and back), Home and End to the
//   first and the last; Enter and Space choose (the items are buttons). Escape closes
//   it and does not reach the screen's own keys (ui/events.js onKeys).
// - Closing without a choice (a tap outside, Escape, Android's back gesture, which
//   the browser makes as a close, or closeDialogs of ui/dialogs.js when the screen
//   hides) and closing with a choice both return the focus to the button.
// - Opening it adds nothing to the history; the router changes screens as without it
//   (the screen's hide closes it).

/** The gap between the button and the menu, in px. */
const GAP = 4;

/**
 * Opens the menu below `button` and waits for a choice.
 * @param {HTMLDialogElement} menu
 * @param {HTMLElement} button the button that opened it; it gets the focus back
 * @returns {Promise<string | null>} the chosen item's value, or null
 */
export function openMenu(menu, button) {
  // Browsers ignore showModal() on an open modal: a second wait would never settle.
  if (menu.open) return Promise.reject(new Error(`openMenu: the menu '${menu.id}' is already open.`));

  return new Promise((resolve) => {
    let settled = false;
    // Closes the menu (when still open) and settles; once only.
    const settle = (/** @type {string | null} */ value) => {
      if (settled) return;
      settled = true;
      menu.removeEventListener('click', onClick);
      menu.removeEventListener('keydown', onKeyDown);
      menu.removeEventListener('close', onClose);
      window.removeEventListener('resize', onResize);
      if (menu.open) menu.close();
      button.setAttribute('aria-expanded', 'false');
      if (button.isConnected) button.focus();
      resolve(value);
    };
    const items = () => /** @type {HTMLButtonElement[]} */ ([...menu.querySelectorAll('[data-menu-item]')]);
    const onClick = (event) => {
      const item = event.target.closest?.('[data-menu-item]');
      if (item && menu.contains(item)) settle(item.value);
      else if (event.target === menu && !isInside(menu, event)) settle(null);
    };
    const onKeyDown = (event) => {
      if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Escape') {
        event.preventDefault(); // the browser would close the menu later, by itself
        event.stopPropagation();
        if (!event.repeat) settle(null);
        return;
      }
      const all = items();
      const next = focusTarget(event.key, all.indexOf(document.activeElement), all.length);
      if (next === null) return;
      event.preventDefault(); // no scrolling of the page
      all[next].focus();
    };
    // A close made by the browser itself (Android's back gesture) or by closeDialogs.
    const onClose = () => {
      if (!menu.open) settle(null);
    };
    const onResize = () => place(menu, button);

    // Opened first: when that throws (e.g. not in the page), the promise rejects and
    // no listeners are left behind.
    place(menu, button);
    menu.showModal();
    button.setAttribute('aria-expanded', 'true');
    menu.addEventListener('click', onClick);
    menu.addEventListener('keydown', onKeyDown);
    menu.addEventListener('close', onClose);
    window.addEventListener('resize', onResize);
  });
}

/**
 * The index of the item a key moves the focus to, or null for a key that moves
 * nothing. `index` is the focused item's (-1 when none is).
 * @param {string} key `event.key`
 * @param {number} index
 * @param {number} count the number of items
 * @returns {number | null}
 */
export function focusTarget(key, index, count) {
  if (count === 0) return null;
  switch (key) {
    case 'ArrowDown': return index < 0 ? 0 : (index + 1) % count;
    case 'ArrowUp': return index < 0 ? count - 1 : (index - 1 + count) % count;
    case 'Home': return 0;
    case 'End': return count - 1;
    default: return null;
  }
}

// Puts the menu in the page below the button, its right edge on the button's. In the
// top layer an absolute box is placed in the page's coordinates, so it scrolls with it.
function place(menu, button) {
  const box = button.getBoundingClientRect();
  menu.style.top = `${box.bottom + window.scrollY + GAP}px`;
  menu.style.right = `${document.documentElement.clientWidth - box.right - window.scrollX}px`;
}

/** Whether a click lies within the menu's box. */
function isInside(menu, { clientX, clientY }) {
  const box = menu.getBoundingClientRect();
  return clientX >= box.left && clientX <= box.right && clientY >= box.top && clientY <= box.bottom;
}
