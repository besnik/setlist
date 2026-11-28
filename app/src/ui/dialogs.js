// Side effects of dialogs (design guidelines, "Components (M5)", Dialog): opens a
// dialog built by ui/components/dialog.js as a modal and resolves with the value of
// the chosen button. Escape and a tap outside the dialog count as the safe choice
// (the first button). Focus returns to the element that had it before, usually the
// button that opened the dialog.
//
// - Escape: the native <dialog> closes by itself; the key press is kept from the
//   screen's own Escape (ui/events.js onKeys on document), so it only closes the dialog.
// - A tap outside: a click on the backdrop and on the dialog's own padding both have
//   the <dialog> as their target, so the click position is compared with its rectangle.
// - A dialog removed from the page while open fires no close event, so its question
//   would never settle: a screen calls closeDialogs(root) before it hides or renders
//   the part of the page that holds the dialog again.
// - Safari does not focus a button when it is clicked, so the screen passes the
//   opening button; without it the focused element is used.

/**
 * Opens the dialog as a modal and waits for a choice.
 * @param {HTMLDialogElement} dialog
 * @param {Element | null} [opener] gets the focus back on close; the focused element by default
 * @returns {Promise<string>} the value of the chosen button; the first button's value
 *   when the dialog was closed with Escape, a tap outside or closeDialogs(). Button
 *   values must not be empty (an empty one reads as the safe choice).
 */
export function openDialog(dialog, opener = document.activeElement) {
  // Browsers ignore showModal() on an open modal: a second question would never settle.
  if (dialog.open) return Promise.reject(new Error(`openDialog: the dialog '${dialog.id}' is already open.`));
  const safeChoice = dialog.querySelector('[data-dialog-choice]')?.value ?? '';

  const onClick = (event) => {
    const choice = event.target.closest?.('[data-dialog-choice]');
    if (choice && dialog.contains(choice)) dialog.close(choice.value);
    else if (event.target === dialog && !isInside(dialog, event)) dialog.close(safeChoice);
  };
  const onKeyDown = (event) => {
    if (event.key === 'Escape') event.stopPropagation();
  };

  return new Promise((resolve) => {
    const onClose = () => {
      dialog.removeEventListener('click', onClick);
      dialog.removeEventListener('keydown', onKeyDown);
      dialog.removeEventListener('close', onClose);
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
      // Escape closes the native dialog without a value.
      resolve(dialog.returnValue || safeChoice);
    };
    // Opened first: when that throws (e.g. not in the page), the promise
    // rejects and no listeners are left behind.
    dialog.showModal();
    dialog.returnValue = '';
    dialog.addEventListener('click', onClick);
    dialog.addEventListener('keydown', onKeyDown);
    dialog.addEventListener('close', onClose);
  });
}

/**
 * Closes every open dialog inside `root` with its safe choice, e.g. before a
 * screen is hidden, so no question is left waiting.
 * @param {ParentNode} root
 */
export function closeDialogs(root) {
  for (const dialog of root.querySelectorAll('dialog[open]')) {
    dialog.close(dialog.querySelector('[data-dialog-choice]')?.value ?? '');
  }
}

/** Whether a click lies within the dialog's box (its padding included). */
function isInside(dialog, { clientX, clientY }) {
  const box = dialog.getBoundingClientRect();
  return clientX >= box.left && clientX <= box.right && clientY >= box.top && clientY <= box.bottom;
}
