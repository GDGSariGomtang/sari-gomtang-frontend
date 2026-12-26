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
