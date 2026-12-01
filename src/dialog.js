const openDialogs = [];

function focusWithoutScrolling(element) {
  element?.focus({ preventScroll: true });
}

export function createDialog({
  container,
  opener = null,
  closeButton = null,
  initialFocus = null,
  returnFocus = null,
  dismissOnBackdrop = true,
  onOpen = null,
  onClose = null,
}) {
  if (!container) return null;

  const dialog = {
    isOpen: () => !container.classList.contains("hidden"),

    open() {
      if (dialog.isOpen()) return;

      container.classList.remove("hidden");
      opener?.setAttribute("aria-expanded", "true");

      onOpen?.();
      focusWithoutScrolling(initialFocus || closeButton);

      if (!openDialogs.includes(dialog)) openDialogs.push(dialog);
    },

    close() {
      if (!dialog.isOpen()) return;

      container.classList.add("hidden");
      opener?.setAttribute("aria-expanded", "false");

      onClose?.();
      focusWithoutScrolling(returnFocus || opener);

      const index = openDialogs.indexOf(dialog);
      if (index !== -1) openDialogs.splice(index, 1);
    },

    toggle() {
      if (dialog.isOpen()) dialog.close();
      else dialog.open();
    },
  };

  opener?.addEventListener("click", () => dialog.toggle());
  closeButton?.addEventListener("click", () => dialog.close());

  if (dismissOnBackdrop) {
    container.addEventListener("click", (event) => {
      if (event.target === container) dialog.close();
    });
  }

  return dialog;
}

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;

  const dialog = openDialogs[openDialogs.length - 1];
  if (!dialog) return;

  event.preventDefault();
  dialog.close();
});
