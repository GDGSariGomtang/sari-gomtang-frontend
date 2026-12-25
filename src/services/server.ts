import { apiRequest, ApiError } from "./api";
import type { ApiRequestOptions } from "./api";
import type { Category } from "./demo";

export const categoryLabels = {
  SUNLIGHT: "햇살", MOONLIGHT: "달빛", WISDOM: "지혜", COURAGE: "용기", LOVE: "사랑",
} as const satisfies Record<string, Category>;
export type ServerCategory = keyof typeof categoryLabels;
export type ServerDiary = {
  id: string; diaryDate: string; content: string; category: ServerCategory;
};
export type Reward = {
  id: string; foodType: "GARLIC" | "MUGWORT"; category: ServerCategory;
};
export type Bear = {
  id: string;
  stage: "EGG" | "BABY_BEAR" | "YOUNG_BEAR" | "ADULT_BEAR" | "HALF_HUMAN" | "HUMAN";
  feedingCount: number;
  personalityCounts: Record<ServerCategory, number>;
};
export type Profile = { userId: string; email: string | null };
type Tokens = {
  accessToken: string; tokenType: string; expiresIn: number;
  refreshToken: string; refreshExpiresIn: number;
};
type Credentials = { email: string; password: string };
type DiaryInput = { content: string; category: ServerCategory };
type DiaryPage = { items: ServerDiary[]; nextCursor: string | null };
type CreatedDiary = ServerDiary & { reward: Reward | null };
type FeedingResult = { rewardId: string; character: Bear; newBear: Bear | null };
const storageKey = "harugom-server-session-v1:" + (import.meta.env.VITE_API_BASE_URL || "/api/v1");

function readSession(): Tokens | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(storageKey) || "null");
    return typeof value?.accessToken === "string" && typeof value?.refreshToken === "string" ? value : null;
  } catch { return null; }
}
let session = readSession();
let refreshing: Promise<Tokens> | null = null;
function setSession(value: Tokens | null) {
  session = value;
  try {
    if (value) sessionStorage.setItem(storageKey, JSON.stringify(value));
    else sessionStorage.removeItem(storageKey);
  } catch { /* in-memory session still works */ }
}
export function hasSession() { return session !== null; }

async function refreshSession(previous: Tokens): Promise<Tokens> {
  if (session && session !== previous) return session;
  if (!session) throw new ApiError(401, { detail: "다시 로그인해 주세요." });
  if (!refreshing) {
    refreshing = apiRequest<Tokens>("/auth/refresh", {
      method: "POST", json: { refreshToken: previous.refreshToken },
    }).then((tokens) => {
      setSession(tokens);
      return tokens;
    }).catch((error: unknown) => {
      if (error instanceof ApiError && [400, 401, 403].includes(error.status)) setSession(null);
      throw error;
    }).finally(() => { refreshing = null; });
  }
  return refreshing;
}

async function authorized<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const current = session;
  if (!current) throw new ApiError(401, { detail: "로그인이 필요합니다." });
  const call = (token: string) => {
    const headers = new Headers(options.headers);
    headers.set("Authorization", "Bearer " + token);
    return apiRequest<T>(path, { ...options, headers });
  };
  try { return await call(current.accessToken); }
  catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    const next = await refreshSession(current);
    try { return await call(next.accessToken); }
    catch (retryError) {
      if (retryError instanceof ApiError && retryError.status === 401) setSession(null);
      throw retryError;
    }
  }
}
const post = (json: unknown, key?: string): ApiRequestOptions => ({
  method: "POST", json, headers: key ? { "Idempotency-Key": key } : undefined,
});
const id = encodeURIComponent;
export const server = {
  signup: (credentials: Credentials) => apiRequest<Profile>("/auth/signup", post(credentials)),
  async login(credentials: Credentials) {
    const tokens = await apiRequest<Tokens>("/auth/login", post(credentials));
    setSession(tokens);
  },
  async logout() {
    await authorized<void>("/auth/logout", { method: "POST" });
    setSession(null);
  },
  me: () => authorized<Profile>("/auth/me"),
  characters: () => authorized<{ items: Bear[] }>("/characters"),
  rewards: () => authorized<{ items: Reward[] }>("/food-rewards?state=AVAILABLE"),
  diaries: (date: string, cursor?: string) => {
    const query = new URLSearchParams({ date, limit: "50" });
    if (cursor) query.set("cursor", cursor);
    return authorized<DiaryPage>("/diaries?" + query);
  },
  diary: (diaryId: string) => authorized<ServerDiary>("/diaries/" + id(diaryId)),
  createDiary: (input: DiaryInput, key: string) => authorized<CreatedDiary>("/diaries", post(input, key)),
  updateDiary: (diaryId: string, input: DiaryInput) =>
    authorized<ServerDiary>("/diaries/" + id(diaryId), { method: "PATCH", json: input }),
  deleteDiary: (diaryId: string) => authorized<void>("/diaries/" + id(diaryId), { method: "DELETE" }),
  feed: (bearId: string, rewardId: string, key: string) =>
    authorized<FeedingResult>("/characters/" + id(bearId) + "/feedings", post({ rewardId }, key)),
};

export const foodLabel = (reward: Reward) => reward.foodType === "GARLIC" ? "마늘" : "쑥";
export const stageLabels: Record<Bear["stage"], string> = {
  EGG: "알", BABY_BEAR: "아기곰", YOUNG_BEAR: "조금 큰 곰", ADULT_BEAR: "어른곰",
  HALF_HUMAN: "반곰반인간", HUMAN: "인간",
};
export function seoulToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  return ["year", "month", "day"].map((type) => parts.find((p) => p.type === type)?.value).join("-");
}
