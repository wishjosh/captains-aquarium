// A call is shared while it is in flight and after it succeeds. A failed call can be made again.
export function sceneLoadOnce(load) {
  let request;
  return () => request ??= Promise.resolve().then(load).catch(error => {
    request = null;
    throw error;
  });
}

const modules = new Map();
export function sceneModule(url) {
  const href = new URL(url);
  const key = href.href;
  if (!modules.has(key)) {
    let retry = 0;
    modules.set(key, sceneLoadOnce(() => {
      // The browser can remember a failed module fetch for this document.
      if (retry) href.searchParams.set("retry", retry);
      return import(href.href).catch(error => { retry++; throw error; });
    }));
  }
  return modules.get(key)();
}

function pause(ms, signal) {
  return new Promise(resolve => {
    const done = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal?.addEventListener("abort", done, { once: true });
    if (signal?.aborted) done();
  });
}

// Load can reject on a failed fetch. Check the signal before applying its results to the view.
export async function retrySceneLoad(load, { signal, onWaiting, delay = 2500 } = {}) {
  let waiting = false;
  const clear = () => {
    if (waiting) { waiting = false; onWaiting?.(false); }
  };
  signal?.addEventListener("abort", clear, { once: true });
  try {
    while (!signal?.aborted) {
      try {
        const result = await load(signal);
        return signal?.aborted ? undefined : result;
      } catch {
        if (signal?.aborted) return;
        if (!waiting) { waiting = true; onWaiting?.(true); }
        await pause(delay, signal);
      }
    }
  } finally {
    signal?.removeEventListener("abort", clear);
    clear();
  }
}
