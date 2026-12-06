const blockCopy = (event) => {
  event.preventDefault();
  event.stopPropagation();
};

const blockCopyShortcut = (event) => {
  if ((event.ctrlKey || event.metaKey) && ['c', 'x'].includes(event.key.toLowerCase())) blockCopy(event);
};

export function blockCopying() {
  document.addEventListener('copy', blockCopy, true);
  document.addEventListener('cut', blockCopy, true);
  document.addEventListener('keydown', blockCopyShortcut, true);
}
