const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data: unknown = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const errorMessage =
      typeof data === 'object' && data !== null && 'error' in data && typeof data.error === 'string'
        ? data.error
        : isJson
          ? `Request failed (${response.status})`
          : `API returned a non-JSON response (${response.status}). Check the backend deployment and API URL.`;
    throw new Error(errorMessage);
  }
  if (!isJson) {
    throw new Error(`API returned an unexpected non-JSON response (${response.status}).`);
  }
  return data as T;
}

export interface UpdateEventPayload {
  title?: string;
  category?: string;
  eventDateTime?: string;
  description?: string;
  venueId?: number;
  prices?: Record<string, number>;
}

export async function updateEvent(eventId: number, payload: UpdateEventPayload) {
  return apiFetch(`/api/events/${eventId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}