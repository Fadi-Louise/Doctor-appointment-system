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

// Fetches a public JSON endpoint and tracks loading and error state
export function useApi(path) {
  const [state, setState] = useState({ data: null, loading: true, error: false });

  useEffect(() => {
    let active = true;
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
