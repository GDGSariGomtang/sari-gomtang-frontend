export class ApiError extends Error {
  constructor(public readonly status: number, public readonly body: unknown) {
    const detail = body && typeof body === "object" && "detail" in body
      ? body.detail : undefined;
    super(typeof detail === "string" ? detail : `서버 요청에 실패했어요. (HTTP ${status})`);
    this.name = "ApiError";
  }
}
export type ApiRequestOptions = Omit<RequestInit, "body"> & { json?: unknown };

export async function apiRequest<T>(
  path: string,
  { json, headers: inputHeaders, ...options }: ApiRequestOptions = {},
): Promise<T> {
  if (!path.startsWith("/") || path.startsWith("//")) throw new Error("잘못된 API 경로입니다.");
  const headers = new Headers(inputHeaders);
  headers.set("Accept", "application/json");
  if (json !== undefined) headers.set("Content-Type", "application/json");
  const base = (import.meta.env.VITE_API_BASE_URL || "/api/v1").replace(/\/+$/, "");
  const response = await fetch(base + path, {
    ...options,
    headers,
    signal: options.signal ?? AbortSignal.timeout(20000),
    body: json === undefined ? undefined : JSON.stringify(json),
  });
  const raw = await response.text();
  let body: unknown;
  if (raw) {
    try { body = JSON.parse(raw); } catch { body = raw; }
  }
  if (!response.ok) throw new ApiError(response.status, body);
  if (raw && typeof body === "string") throw new Error("서버 응답이 JSON 형식이 아니에요. API 주소를 확인해 주세요.");
  return body as T;
}
