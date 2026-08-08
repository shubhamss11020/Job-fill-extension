export class WorkdayObserver {
  private observer: MutationObserver | null = null;
  private callback: () => void;

  constructor(onDomChange: () => void) {
    this.callback = onDomChange;
  }

  start() {
    if (this.observer) return;

    let debounceTimer: any = null;

    this.observer = new MutationObserver((mutations) => {
      const hasRelevantChanges = mutations.some((m) =>
        m.addedNodes.length > 0 || m.type === 'attributes'
      );

      if (hasRelevantChanges) {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          this.callback();
        }, 600);
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-hidden', 'aria-invalid', 'class', 'style'],
    });
  }

  stop() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
  }
}
