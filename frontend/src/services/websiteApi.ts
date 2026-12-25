import type { AppSettings, DashboardStats, Monitor, MonitorPayload, NotificationSettings, Recipient, EmailHistoryItem, User, PaginatedActivityResponse, Incident } from '@/types/monitor';

export type WebsiteStatus = 'UP' | 'DOWN';

export type WebsiteCheckResponse = {
  website: string;
  status: WebsiteStatus;
  statusCode: number;
  responseTime: string;
  checkedAt: string;
  error?: string;
};

const API_URL = (import.meta.env.VITE_API_URL ?? '/api/v1').replace(/\/$/, '');

type ApiErrorResponse = {
  error?: string;
  message?: string;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  const token = localStorage.getItem('websage_token');
  const headers = new Headers(init?.headers);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (typeof window !== 'undefined' && window.location) {
    headers.set('X-Frontend-Origin', window.location.origin);
  }

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
    });
  } catch {
    throw new Error('Cannot reach the Website Monitoring API. Make sure the Go backend is running on port 8080.');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = (await response.json()) as unknown;

  if (!response.ok) {
    throw new Error(errorMessage(payload));
  }

  return payload as T;
}

function errorMessage(payload: unknown): string {
  if (typeof payload === 'object' && payload !== null) {
    const errorPayload = payload as ApiErrorResponse;
    if (errorPayload.error) {
      return errorPayload.error;
    }
    if (errorPayload.message) {
      return errorPayload.message;
    }
  }
  return 'Website Monitoring API request failed.';
}

export function validateWebsiteUrl(value: string): string | null {
  const trimmedValue = value.trim();

  if (!trimmedValue) {
    return 'Enter a website URL.';
  }

  try {
    const parsedUrl = new URL(trimmedValue);
    const hostname = parsedUrl.hostname.toLowerCase();

    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return 'Only http and https URLs are supported.';
    }

    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
      return 'Localhost URLs are not supported.';
    }

    if (!hostname.includes('.')) {
      return 'Enter a public website URL.';
    }
  } catch {
    return 'Enter a valid URL, including http:// or https://.';
  }

  return null;
}

export async function checkWebsite(url: string): Promise<WebsiteCheckResponse> {
  return request<WebsiteCheckResponse>('/check', {
    method: 'POST',
    body: JSON.stringify({ url }),
  });
}

export function listMonitors(): Promise<Monitor[]> {
  return request<Monitor[]>('/monitors');
}

export function createMonitor(payload: MonitorPayload): Promise<Monitor> {
  return request<Monitor>('/monitors', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateMonitor(id: string, payload: MonitorPayload): Promise<Monitor> {
  return request<Monitor>(`/monitors/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteMonitor(id: string): Promise<void> {
  return request<void>(`/monitors/${id}`, { method: 'DELETE' });
}

export function getDashboardStats(): Promise<DashboardStats> {
  return request<DashboardStats>('/dashboard/stats');
}

export function getRecentActivity(
  page = 1,
  perPage = 100,
  date?: string,
  monitorId?: string,
  status?: string,
  search?: string
): Promise<PaginatedActivityResponse> {
  const params = new URLSearchParams();
  params.set('page', page.toString());
  params.set('per_page', perPage.toString());
  if (date) params.set('date', date);
  if (monitorId && monitorId !== 'ALL') params.set('monitor_id', monitorId);
  if (status && status !== 'ALL') params.set('status', status);
  if (search) params.set('search', search);

  return request<PaginatedActivityResponse>(`/activity?${params.toString()}`);
}

export function listIncidents(status?: 'OPEN' | 'RESOLVED'): Promise<Incident[]> { return request<Incident[]>(`/incidents${status ? `?status=${status}` : ''}`); }

export function getSettings(): Promise<AppSettings> {
  return request<AppSettings>('/settings');
}

export function updateSettings(payload: AppSettings): Promise<AppSettings> {
  return request<AppSettings>('/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function getNotificationSettings(): Promise<NotificationSettings> {
  return request<NotificationSettings>('/notifications/settings');
}

export function updateNotificationSettings(payload: NotificationSettings): Promise<NotificationSettings> {
  return request<NotificationSettings>('/notifications/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function sendTestEmail(settings: NotificationSettings, email: string): Promise<{ status: string; message: string }> {
  return request<{ status: string; message: string }>('/notifications/test', {
    method: 'POST',
    body: JSON.stringify({ settings, email }),
  });
}

export function listRecipients(): Promise<Recipient[]> {
  return request<Recipient[]>('/notifications/recipients');
}

export function addRecipient(email: string): Promise<Recipient> {
  return request<Recipient>('/notifications/recipients', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export function deleteRecipient(id: string): Promise<void> {
  return request<void>(`/notifications/recipients/${id}`, {
    method: 'DELETE',
  });
}

export function getNotificationHistory(limit = 50): Promise<EmailHistoryItem[]> {
  return request<EmailHistoryItem[]>(`/notifications/history?limit=${limit}`);
}

export function login(payload: any): Promise<any> {
  return request<any>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getCurrentUser(): Promise<User> {
  return request<User>('/auth/me');
}

// Accept the current token explicitly because logout clears browser storage
// before the request finishes, while the server still needs it to revoke the
// session.
export function logout(token?: string): Promise<any> {
  return request<any>('/auth/logout', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
}

export function setPassword(payload: any): Promise<any> {
  return request<any>('/auth/set-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function forgotPassword(payload: { email: string }): Promise<{ message: string }> {
  return request<{ message: string }>('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function resetPassword(payload: any): Promise<{ message: string }> {
  return request<{ message: string }>('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function listUsers(): Promise<User[]> {
  return request<User[]>('/users');
}

export function inviteUser(payload: { email: string; role: string }): Promise<any> {
  return request<any>('/users/invite', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteUser(id: string): Promise<any> {
  return request<any>(`/users/${id}`, { method: 'DELETE' });
}

