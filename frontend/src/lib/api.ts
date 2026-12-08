const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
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