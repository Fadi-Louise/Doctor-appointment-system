import { useEffect, useState } from 'react';

// Sends a JSON body and resolves with { ok, status, data }; the server answers JSON when asked
export async function sendJson(method, path, body) {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data };
}

export function postJson(path, body) {
  return sendJson('POST', path, body);
}

// Sends multipart form data; the browser sets the boundary, so no Content-Type header here
export async function sendForm(method, path, formData) {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
    body: formData,
  });
  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data };
}

// Picks the message to show: the server's error text, or the first validation message
export function errorText(data, fallback) {
  return data?.error || data?.errors?.[0]?.msg || fallback;
}

// Fetches a public JSON endpoint and tracks loading and error state
export function useApi(path, { refreshIntervalMs = 0 } = {}) {
  const [state, setState] = useState({ data: null, loading: true, error: false });

  useEffect(() => {
    let active = true;
    let requestInFlight = false;
    setState((current) => (current.loading && !current.error ? current : { data: null, loading: true, error: false }));
    const load = () => {
      if (requestInFlight) return;
      requestInFlight = true;
      fetch(path, {
        headers: { Accept: 'application/json' },
        cache: refreshIntervalMs > 0 ? 'no-store' : 'default',
      })
        .then((response) => {
          if (!response.ok) throw new Error(`Request failed: ${response.status}`);
          return response.json();
        })
        .then((data) => {
          if (active) setState({ data, loading: false, error: false });
        })
        .catch(() => {
          if (active) {
            setState((current) => (refreshIntervalMs > 0
              ? { ...current, loading: false, error: true }
              : { data: null, loading: false, error: true }));
          }
        })
        .finally(() => {
          requestInFlight = false;
        });
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') load();
    };

    load();
    if (refreshIntervalMs > 0) {
      const interval = window.setInterval(load, refreshIntervalMs);
      window.addEventListener('focus', refreshWhenVisible);
      document.addEventListener('visibilitychange', refreshWhenVisible);
      return () => {
        active = false;
        window.clearInterval(interval);
        window.removeEventListener('focus', refreshWhenVisible);
        document.removeEventListener('visibilitychange', refreshWhenVisible);
      };
    }

    return () => {
      active = false;
    };
  }, [path, refreshIntervalMs]);

  return state;
}
