import type { Category } from "./demo";

const categories: Category[] = ["햇살", "달빛", "지혜", "용기", "사랑"];

export async function recommendAiCategory(
  content: string,
  signal?: AbortSignal,
): Promise<Category> {
  const response = await fetch("/api/ai/classify", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ content }),
    signal,
  });

  if (!response.ok) {
    throw new Error("AI 분류 요청 실패");
  }

  const data: unknown = await response.json();

  if (
    !data ||
    typeof data !== "object" ||
    !("category" in data) ||
    !categories.includes((data as { category: Category }).category)
  ) {
    throw new Error("AI 분류 결과 오류");
  }

  return (data as { category: Category }).category;
}

// 서버 경유: Gemini API 키는 브라우저로 전달하지 않습니다.
export async function generateAiMemory(
  diary: { id:string; date:string; category: Category; content:string },
  bearName:string, signal?:AbortSignal,
): Promise<string> {
  const response = await fetch("/api/ai/memory", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ diary, bearName }), signal,
  });
  if(!response.ok) throw new Error("AI 기억 생성 요청에 실패했어요.");
  const data: unknown = await response.json();
  if(!data || typeof data !== "object" || !("memory" in data) ||
     typeof (data as {memory?:unknown}).memory !== "string" ||
     !(data as {memory:string}).memory.trim())
    throw new Error("AI가 올바른 기억을 보내지 않았어요.");
  return (data as {memory:string}).memory.trim();
}
