import { useLayoutEffect, useRef } from 'react';

const TABBABLE = 'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]';

/**
 * Native modal dialogs make the rest of the document inert, including an
 * already-open dialog beneath this one. Wrap Tab at both ends so focus also
 * stays in the dialog at the document/browser boundary.
 */
export function openModalDialog(
  dialog: HTMLDialogElement,
  onDismiss: () => void,
  fallback: string,
): () => void {
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const onCancel = (event: Event) => {
    event.preventDefault();
    onDismiss();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    const stops = [...dialog.querySelectorAll<HTMLElement>(TABBABLE)].filter((el) =>
      el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert]') &&
      el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible');
    const boundary = event.shiftKey ? stops[0] : stops[stops.length - 1];
    if (stops.includes(document.activeElement as HTMLElement) && document.activeElement !== boundary) return;
    event.preventDefault();
    const next = event.shiftKey ? stops[stops.length - 1] : stops[0];
    (next ?? dialog).focus();
  };

  dialog.showModal();
  dialog.querySelector<HTMLElement>('[data-modal-focus]')?.focus();
  dialog.addEventListener('cancel', onCancel);
  dialog.addEventListener('keydown', onKey);

  return () => {
    dialog.removeEventListener('cancel', onCancel);
    dialog.removeEventListener('keydown', onKey);
    if (!dialog.open) return;
    dialog.close();
    if (opener?.isConnected && opener !== document.body) {
      opener.focus({ preventScroll: true });
      if (document.activeElement === opener) return;
    }
    document.querySelector<HTMLElement>(fallback)?.focus();
  };
}

export function useModalDialog(onDismiss: () => void, fallback: string) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (dialog) return openModalDialog(dialog, () => dismissRef.current(), fallback);
  }, [fallback]);
  return dialogRef;
}
