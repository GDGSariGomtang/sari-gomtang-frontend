import test from "node:test";
import assert from "node:assert/strict";
import classify from "../api/ai/classify.js";
import memory from "../api/ai/memory.js";

const post = (url, body) =>
  new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

test("AI endpoints reject invalid input and wrong methods", async () => {
  const get = await classify.fetch(new Request("http://localhost/api/ai/classify"));
  assert.equal(get.status, 405);
  const empty = await classify.fetch(post("http://localhost/api/ai/classify", { content: " " }));
  assert.equal(empty.status, 400);
  const invalidDate = await memory.fetch(post("http://localhost/api/ai/memory", {
    bearName: "몽글", diary: {
      id: "diary-1", date: "wrong", category: "햇살", content: "따뜻했어",
    },
  }));
  assert.equal(invalidDate.status, 400);
});

test("AI endpoints fail safely when key is missing", async () => {
  const previous = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const classifyRes = await classify.fetch(post("http://localhost/api/ai/classify", {
      content: "오랜만에 동네를 걸었어.",
    }));
    assert.equal(classifyRes.status, 503);
    const memoryRes = await memory.fetch(post("http://localhost/api/ai/memory", {
      bearName: "몽글", diary: {
        id: "diary-1", date: "2026-12-26", category: "햇살", content: "따뜻했어",
      },
    }));
    assert.equal(memoryRes.status, 503);
  } finally {
    if (previous !== undefined) process.env.GEMINI_API_KEY = previous;
  }
});

test("Gemini JSON responses are validated and private key stays in headers", async () => {
  const oldKey = process.env.GEMINI_API_KEY;
  const oldModel = process.env.GEMINI_MODEL;
  const oldFetch = globalThis.fetch;
  process.env.GEMINI_API_KEY = "unit-test-key";
  process.env.GEMINI_MODEL = "unit-test-model";
  let calls = 0;
  globalThis.fetch = async (url, options) => {
    calls += 1;
    assert.match(String(url), /generativelanguage\.googleapis\.com/);
    assert.equal(options.headers["x-goog-api-key"], "unit-test-key");
    assert.equal(options.headers["Content-Type"], "application/json");
    return new Response(JSON.stringify({
      candidates: [{
        content: { parts: [{ text: JSON.stringify(
          calls === 1 ? { category: "용기" } : { memory: "우리 그날 잘 해냈지." }
        ) }] },
      }],
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const category = await classify.fetch(post("http://localhost/api/ai/classify", {
      content: "오늘 처음으로 발표를 했어.",
    }));
    assert.equal(category.status, 200);
    assert.deepEqual(await category.json(), { category: "용기" });
    const recall = await memory.fetch(post("http://localhost/api/ai/memory", {
      bearName: "몽글", diary: {
        id: "note-1", date: "2026-12-26", category: "용기",
        content: "오늘 처음으로 발표를 했어.",
      },
    }));
    assert.equal(recall.status, 200);
    assert.deepEqual(await recall.json(), {
      memory: "우리 그날 잘 해냈지.", diaryId: "note-1",
    });
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = oldKey;
    if (oldModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = oldModel;
  }
});
