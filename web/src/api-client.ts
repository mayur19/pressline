// Thin wrapper over the designer API. Errors come back as values, never
// as thrown exceptions, so the UI can show the task that blocks a feature.

export interface ApiError {
  readonly code: string;
  readonly message: string;
  readonly task?: string;
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: ApiError };

async function call<T>(path: string, init?: RequestInit): Promise<Result<T>> {
  try {
    const res = await fetch(path, init);
    const body = (await res.json()) as T | { error: ApiError };
    if (!res.ok) return { ok: false, error: (body as { error: ApiError }).error };
    return { ok: true, value: body as T };
  } catch (err) {
    return { ok: false, error: { code: "NETWORK", message: err instanceof Error ? err.message : String(err) } };
  }
}

export const listTemplates = () => call<{ templates: string[] }>("/api/templates");
export const getTemplate = (name: string) => call<{ name: string; source: string }>(`/api/templates/${encodeURIComponent(name)}`);
export const preview = (name: string) =>
  call<{ pages: number }>("/api/preview", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ template: name, sample: 0 }) });
export const validate = (name: string, source: string) =>
  call<{ errors: unknown[] }>("/api/templates/validate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, source }) });
