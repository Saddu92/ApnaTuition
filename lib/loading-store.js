let pendingRequests = 0;

const listeners = new Set();

function notify() {
  listeners.forEach((listener) => listener());
}

export function startLoading() {
  pendingRequests += 1;
  notify();
}

export function stopLoading() {
  pendingRequests = Math.max(0, pendingRequests - 1);
  notify();
}

export function getLoadingSnapshot() {
  return pendingRequests > 0;
}

export function subscribeLoading(listener) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export async function trackedFetch(input, options) {
  startLoading();

  try {
    return await fetch(input, options);
  } finally {
    stopLoading();
  }
}