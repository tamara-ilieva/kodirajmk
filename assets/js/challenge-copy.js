(() => {
  "use strict";

  const protectedContent = document.querySelectorAll("[data-challenge-copy-protected]");

  function preventChallengeCopy(event) {
    const target = event.target;
    if (target instanceof HTMLElement &&
        (target.matches("input, textarea") || target.isContentEditable)) return;

    const selection = document.getSelection();
    if (!selection || selection.isCollapsed) return;

    for (let index = 0; index < selection.rangeCount; index += 1) {
      const range = selection.getRangeAt(index);
      for (const content of protectedContent) {
        if (range.intersectsNode(content) && content.getClientRects().length) {
          event.preventDefault();
          return;
        }
      }
    }
  }

  document.addEventListener("copy", preventChallengeCopy, true);
  document.addEventListener("cut", preventChallengeCopy, true);
  document.addEventListener("dragstart", preventChallengeCopy, true);
})();
