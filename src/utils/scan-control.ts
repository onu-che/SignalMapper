// Also bounds native operations that cannot be cancelled. Their late results are ignored.
export async function withDeadline<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  parent: AbortSignal,
  milliseconds: number,
  timeoutMessage: string,
): Promise<T> {
  const controller = new AbortController();
  let rejectAbort: (reason: Error) => void = () => {};
  const interrupted = new Promise<never>((_, reject) => { rejectAbort = reject; });
  const cancel = () => {
    const reason = parent.reason instanceof Error ? parent.reason : new Error('Scan cancelled.');
    rejectAbort(reason);
    controller.abort(reason);
  };
  parent.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(() => {
    const reason = new Error(timeoutMessage);
    rejectAbort(reason);
    controller.abort(reason);
  }, milliseconds);
  try {
    if (parent.aborted) cancel();
    return await Promise.race([
      interrupted,
      Promise.resolve().then(() => {
        if (controller.signal.aborted) throw controller.signal.reason;
        return operation(controller.signal);
      }),
    ]);
  } finally {
    clearTimeout(timer);
    parent.removeEventListener('abort', cancel);
    // Release any remaining native request on error, too.
    controller.abort();
  }
}
