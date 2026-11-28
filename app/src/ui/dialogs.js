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

/**
 * Opens the dialog as a modal and waits for a choice.
 * @param {HTMLDialogElement} dialog
 * @returns {Promise<string>} the value of the chosen button; the first button's value
 *   when the dialog was closed with Escape, a tap outside or closeDialogs()
 */
export function openDialog(dialog) {
  const safeChoice = dialog.querySelector('[data-dialog-choice]')?.value ?? '';
  const opener = document.activeElement;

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
    dialog.addEventListener('click', onClick);
    dialog.addEventListener('keydown', onKeyDown);
    dialog.addEventListener('close', onClose);
    dialog.returnValue = '';
    dialog.showModal();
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
