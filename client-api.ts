export interface ApiResult<T = any> { ok: boolean; status: number; data?: T; code?: string }
export async function api<T = any>(url: string, init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method: init.method ?? 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...init.headers },
      body: init.body === undefined ? undefined : JSON.stringify(init.body)
    });
    const data = await res.json().catch(() => ({}));
    return res.ok ? { ok: true, status: res.status, data } : { ok: false, status: res.status, code: data?.error?.code ?? 'INTERNAL' };
  } catch {
    return { ok: false, status: 0, code: 'OFFLINE' };
  }
}
