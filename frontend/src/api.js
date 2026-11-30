export class ApiError extends Error {
  constructor(status, data) {
    super(typeof data.message === 'string' ? data.message : 'A solicitação não pôde ser concluída.');
    this.status = status;
    this.campos = data.campos ?? {};
  }
}

export async function request(path, { method = 'GET', body, signal, csrfToken } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (csrfToken) headers['X-CSRFToken'] = csrfToken;

  const response = await fetch(`/api${path}`, {
    method, headers, signal,
    credentials: 'same-origin',
    cache: 'no-store',
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(response.status, data ?? {});
  }
  if (response.status !== 204) return response.json();
}

export async function write(path, method, body) {
  const { csrfToken } = await request('/csrf');
  return request(path, { method, body, csrfToken });
}
