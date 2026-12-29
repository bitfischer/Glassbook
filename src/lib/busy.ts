/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

// Says that a request is under way and stops a second one. Returns how to undo both.
export function markBusy(button: HTMLElement | null | undefined): () => void {
  if (!(button instanceof HTMLButtonElement)) return () => {};
  const label = button.innerHTML;
  button.textContent = button.dataset.busy ?? 'Working…';
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  return () => {
    button.innerHTML = label;
    button.disabled = false;
    button.removeAttribute('aria-busy');
  };
}
