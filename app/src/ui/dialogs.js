// Side effects of dialogs (design guidelines, "Components (M5)", Dialog): opens a
// dialog built by ui/components/dialog.js as a modal and resolves with the value of
// the chosen button. Escape and a tap outside the dialog count as the safe choice
// (the first button, or the one marked safe in a dialog with stacked buttons or with
// safeLast, where it is last). Focus returns to the element that had it before,
// usually the button that opened the dialog.
//
// - One way to settle: every close made here (a button, a tap outside, Escape,
//   closeDialogs) closes the dialog and settles its question in the same moment. The
//   browser fires the `close` event later, as a separate task; a question settled only
//   by it would still look open to a key press or a Back that comes first. The event
//   settles only a close the browser makes by itself (e.g. Android's back gesture).
// - Escape: handled here (the browser's own close is prevented), and the key press is
//   kept from the screen's own Escape (ui/events.js onKeys on document).
// - A tap outside: a click on the backdrop and on the dialog's own padding both have
//   the <dialog> as their target, so the click position is compared with its rectangle.
// - A dialog removed from the page while open fires no close event, so its question
//   would never settle: a screen calls closeDialogs(root) before it hides or renders
//   the part of the page that holds the dialog again.
// - Safari does not focus a button when it is clicked, so the screen passes the
//   opening button; without it the focused element is used.
// - A question with a form (the name question) passes `check`: a choice other than the
//   safe one closes the dialog only when check says so, e.g. after the screen saved
//   the name; otherwise it stays open (the screen shows the error inside it). While
//   check runs, other choices wait for it and are dropped. Enter in a text field
//   chooses the button marked as the submit button (components/dialog.js).
// - A dialog of several steps (the sync's conflict steps) renders each step into the
//   open dialog; its last step ends the question with answerDialog.

/**
 * Opens the dialog as a modal and waits for a choice.
 * @param {HTMLDialogElement} dialog
 * @param {Element | null} [opener] gets the focus back on close; the focused element by default
 * @param {{ check?: (value: string) => boolean | Promise<boolean> }} [options]
 *   check: called with the value of a chosen button other than the safe one; the dialog
 *   closes with that value only when it returns true, else it stays open
 * @returns {Promise<string>} the value of the chosen button; the safe choice's value
 *   when the dialog was closed with Escape, a tap outside or closeDialogs(). Button
 *   values must not be empty (an empty one reads as the safe choice).
 */
export function openDialog(dialog, opener = document.activeElement, { check } = {}) {
  // Browsers ignore showModal() on an open modal: a second question would never settle.
  if (dialog.open) return Promise.reject(new Error(`openDialog: the dialog '${dialog.id}' is already open.`));
  const safeChoice = safeChoiceOf(dialog);

  return new Promise((resolve) => {
    // Closes the dialog (when still open) and settles the question; once only.
    const settle = (value) => {
      if (settlers.get(dialog) !== settle) return;
      settlers.delete(dialog);
      dialog.removeEventListener('click', onClick);
      dialog.removeEventListener('keydown', onKeyDown);
      dialog.removeEventListener('close', onClose);
      if (dialog.open) dialog.close(value);
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
      resolve(value || safeChoice);
    };
    let checking = false; // check() runs: other choices are dropped
    // A choice of the user: the safe one closes at once, any other after check().
    const choose = async (value) => {
      if (checking) return;
      if (!check || (value || safeChoice) === safeChoice) {
        settle(value);
        return;
      }
      checking = true;
      try {
        if (await check(value)) settle(value); // does nothing when closed meanwhile
      } finally {
        checking = false;
      }
    };
    const onClick = (event) => {
      const choice = event.target.closest?.('[data-dialog-choice]');
      if (choice && dialog.contains(choice)) choose(choice.value);
      else if (event.target === dialog && !isInside(dialog, event)) choose(safeChoice);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Enter' && !event.isComposing && event.target instanceof HTMLInputElement) {
        const submit = dialog.querySelector('[data-dialog-submit]');
        if (!submit) return;
        event.preventDefault();
        choose(submit.value);
        return;
      }
      if (event.key !== 'Escape') return;
      event.preventDefault(); // the browser would close the dialog later, by itself
      event.stopPropagation();
      if (!event.repeat) choose(safeChoice); // the held Escape that opened the question does not close it
    };
    // A close made by the browser itself; its value is empty unless a button gave one.
    // The event of an earlier close can arrive after the dialog was opened again: an
    // open dialog was not closed by it.
    const onClose = () => {
      if (!dialog.open) settle(dialog.returnValue);
    };

    // Opened first: when that throws (e.g. not in the page), the promise
    // rejects and no listeners are left behind.
    dialog.showModal();
    dialog.returnValue = '';
    settlers.set(dialog, settle);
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
    const safeChoice = safeChoiceOf(dialog);
    const settle = settlers.get(dialog);
    if (settle) settle(safeChoice);
    else dialog.close(safeChoice);
  }
}

/**
 * Ends the open question of `dialog` with this value, as if a button with it was
 * chosen; does nothing when it is not open.
 * @param {HTMLDialogElement} dialog
 * @param {string} value not empty
 */
export function answerDialog(dialog, value) {
  settlers.get(dialog)?.(value);
}

// The way to settle each open dialog's question (see the header).
/** @type {WeakMap<HTMLDialogElement, (value: string) => void>} */
const settlers = new WeakMap();

/** The value of the safe choice: the button marked safe, else the first one. */
function safeChoiceOf(dialog) {
  const safe = dialog.querySelector('[data-dialog-safe]') ?? dialog.querySelector('[data-dialog-choice]');
  return safe?.value ?? '';
}

/** Whether a click lies within the dialog's box (its padding included). */
function isInside(dialog, { clientX, clientY }) {
  const box = dialog.getBoundingClientRect();
  return clientX >= box.left && clientX <= box.right && clientY >= box.top && clientY <= box.bottom;
}
