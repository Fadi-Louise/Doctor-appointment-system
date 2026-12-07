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
export function useApi(path) {
  const [state, setState] = useState({ data: null, loading: true, error: false });

  useEffect(() => {
    let active = true;
    setState((current) => (current.loading && !current.error ? current : { data: null, loading: true, error: false }));
    fetch(path, { headers: { Accept: 'application/json' } })
      .then((response) => {
        if (!response.ok) throw new Error(`Request failed: ${response.status}`);
        return response.json();
      })
      .then((data) => {
        if (active) setState({ data, loading: false, error: false });
      })
      .catch(() => {
        if (active) setState({ data: null, loading: false, error: true });
      });
    return () => {
      active = false;
    };
  }, [path]);

  return state;
}
