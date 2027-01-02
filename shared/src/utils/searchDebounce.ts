/** Schedule only text edits. Cleanup invalidates work even when a transport ignores abort. */
export function scheduleSearch(run: (signal: AbortSignal) => void, delayMs = 300) {
    const controller = new AbortController();
    const timer = setTimeout(() => run(controller.signal), delayMs);
    return () => {
        clearTimeout(timer);
        controller.abort();
    };
}
