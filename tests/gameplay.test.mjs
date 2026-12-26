import test from "node:test";
import assert from "node:assert/strict";
import {
  addDiary, categories, emptyPersonality, feedBear, initialState,
  loadDemo, today, validReminderTime,
} from "../src/services/demo.ts";

function fresh() {
  return {
    ...initialState,
    diaries: [], food: [], rewardedDates: [], characters: [], family: [],
    memoryCache: {}, currentDiaryIds: [], personalityCounts: emptyPersonality(),
    feedingHistory: [],
  };
}

test("a first diary grants exactly one food, later diary on the same day does not", () => {
  const first = addDiary(fresh(), "처음 쓴 일기", "햇살");
  assert.equal(first.rewarded, true);
  assert.equal(first.state.food.length, 1);
  const second = addDiary(first.state, "같은 날 추가 일기", "용기");
  assert.equal(second.rewarded, false);
  assert.equal(second.state.diaries.length, 2);
  assert.equal(second.state.food.length, 1);
  assert.equal(second.state.rewardedDates[0], today());
  assert.equal(second.state.currentDiaryIds.length, 2);
});

test("feeding consumes exactly one reward and cannot double-feed an ID", () => {
  const state = fresh();
  state.food = [{ id: "feed-once", kind: "마늘", category: "용기" }];
  const after = feedBear(state, "feed-once");
  assert.equal(after.growth, 1);
  assert.equal(after.food.length, 0);
  assert.equal(after.personalityCounts.용기, 1);
  const duplicate = feedBear(after, "feed-once");
  assert.equal(duplicate.growth, 1);
});

test("21 foods evolve once; dominant and secondary personality use cumulative counts", () => {
  let state = fresh();
  state.bearName = "몽글";
  state.currentDiaryIds = ["diary-bear-a", "diary-bear-b"];
  const categoriesByFeed = [
    ...Array(6).fill("지혜"), ...Array(5).fill("달빛"),
    ...Array(4).fill("햇살"), ...Array(3).fill("용기"),
    ...Array(3).fill("사랑"),
  ];
  assert.equal(categoriesByFeed.length, 21);
  for (const [index, category] of categoriesByFeed.entries()) {
    const food = { id: "food-" + index, kind: index % 2 ? "쑥" : "마늘", category };
    state = feedBear({ ...state, food: [food] }, food.id);
  }
  assert.equal(state.growth, 21);
  assert.equal(state.characters.length, 1);
  const person = state.characters[0];
  assert.equal(person.name, "몽글");
  assert.equal(person.category, "지혜");
  assert.equal(person.secondaryCategory, "달빛");
  assert.deepEqual(person.diaryIds, ["diary-bear-a", "diary-bear-b"]);
  const blocked = feedBear({
    ...state,
    food: [{ id: "extra", kind: "마늘", category: "사랑" }],
  }, "extra");
  assert.equal(blocked.characters.length, 1);
  assert.equal(blocked.growth, 21);
});

test("ties are resolved by first eaten experience, not the last food", () => {
  let state = fresh();
  const order = ["사랑", "지혜", "지혜", "사랑", "용기"];
  for (const [i, category] of order.entries()) {
    state = feedBear({
      ...state, food: [{ id: "tie-" + i, category, kind: "마늘" }],
    }, "tie-" + i);
  }
  assert.equal(state.personalityCounts.사랑, 2);
  assert.equal(state.personalityCounts.지혜, 2);
  assert.equal(state.feedingHistory[0], "사랑");
  assert.equal(categories.length, 5);
});

test("reminder times only accept 24-hour HH:MM", () => {
  assert.equal(validReminderTime("21:00"), true);
  assert.equal(validReminderTime("07:35"), true);
  assert.equal(validReminderTime("24:00"), false);
  assert.equal(validReminderTime("7:35"), false);
  assert.equal(validReminderTime("hello"), false);
});

test("old preview state loads without losing diaries or stored human memories", () => {
  const old = {
    diaries: [{
      id: "earlier-diary", date: "2026-12-20",
      content: "이전 세대 기록", category: "햇살", memoryAllowed: true,
    }],
    characters: [{ id: "previous-human", name: "몽실", category: "햇살" }],
    growth: 0,
  };
  const previous = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => JSON.stringify(old) };
  try {
    const migrated = loadDemo();
    assert.equal(migrated.characters[0].name, "몽실");
    assert.deepEqual(migrated.characters[0].diaryIds, ["earlier-diary"]);
    assert.deepEqual(migrated.currentDiaryIds, []);
    assert.equal(migrated.reminderTime, "21:00");
  } finally {
    if (previous === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previous;
  }
});
