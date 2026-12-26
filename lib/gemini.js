// Shared server-side Gemini utilities. Never expose GEMINI_API_KEY as VITE_*.
export const categories = ["햇살", "달빛", "지혜", "용기", "사랑"];

export function json(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function readJsonBody(request) {
  if (request.method !== "POST") {
    return { error: json(405, { error: "POST 요청만 가능합니다." }) };
  }
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > 25_000) {
    return { error: json(413, { error: "요청이 너무 깁니다." }) };
  }
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).length > 25_000) {
      return { error: json(413, { error: "요청이 너무 깁니다." }) };
    }
    return { data: JSON.parse(text) };
  } catch {
    return { error: json(400, { error: "올바른 JSON 요청이 아닙니다." }) };
  }
}

export async function generateGemini(prompt, text, schema, maxOutputTokens) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return { error: json(503, { error: "AI 설정이 완료되지 않았어요." }) };
  }
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(model) + ":generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: prompt }] },
          contents: [{ role: "user", parts: [{ text }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: schema,
            maxOutputTokens,
          },
        }),
        signal: AbortSignal.timeout(25_000),
      },
    );
    if (!response.ok) {
      // Log only the status; never log the diary, API key or generated content.
      console.error("Gemini request failed (status):", response.status);
      const error = response.status === 429
        ? "Gemini 사용량 한도에 도달했어요. 잠시 후 다시 시도해 주세요."
        : response.status === 401 || response.status === 403
          ? "AI 설정 또는 접근 권한을 확인해 주세요."
          : response.status === 404
            ? "설정된 Gemini 모델을 찾을 수 없어요."
            : "Gemini 요청에 실패했어요.";
      return { error: json(502, { error }) };
    }
    const result = await response.json();
    const raw = (result.candidates?.[0]?.content?.parts ?? [])
      .map((part) => part.text ?? "").join("");
    return { data: JSON.parse(raw) };
  } catch (error) {
    console.error("Gemini invocation error:", error instanceof Error ? error.name : "Unknown");
    return { error: json(502, { error: "AI 응답을 받지 못했어요. 다시 시도해 주세요." }) };
  }
}
