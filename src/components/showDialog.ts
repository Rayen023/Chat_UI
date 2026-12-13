// React runs the ref cleanup before removing the dialog, restoring trigger focus.
export function showDialog(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  dialog.showModal();
  return () => dialog.close();
}
