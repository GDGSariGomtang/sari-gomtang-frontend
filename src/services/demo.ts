// Local preview data. Replace this module with the backend API implementation
// after the request/response contract and authentication are confirmed.
export const categories = ["햇살", "달빛", "지혜", "용기", "사랑"] as const;
export type Category = (typeof categories)[number];
export type FoodKind = "마늘" | "쑥";

const demoKeywords: Record<Category, string[]> = {
  햇살: ["행복", "즐거", "기쁨", "웃", "산책", "기분 좋", "뿌듯", "신났", "맛있", "재밌", "좋았", "기뻤"],
  달빛: ["속상", "슬펐", "슬프", "힘들", "우울", "스트레스", "피곤", "실패", "짜증", "울었", "화났", "걱정", "아쉬", "외로", "지쳤"],
  지혜: ["공부", "배웠", "배우", "독서", "책", "시험", "학습", "복습", "수업", "강의", "알게"],
  용기: ["도전", "발표", "극복", "처음", "용기", "포기하지", "해냈"],
  사랑: ["사랑", "감사", "친구", "가족", "도와", "배려", "선물", "고마", "함께", "같이", "부모님", "동료"],
};

// Local preview: highest keyword score, stable category order on ties, sample 햇살 with no matches.
export function recommendDemoCategory(content: string): Category {
  const scores = categories.map((category) => ({
    category,
    score: demoKeywords[category].filter((keyword) => content.includes(keyword)).length,
  }));
  const highest = Math.max(...scores.map(({ score }) => score));
  return scores.find(({ score }) => score === highest)?.category ?? "햇살";
}

export type Diary = {
  id: string;
  date: string;
  content: string;
  category: Category;
  memoryAllowed: boolean;
};
export type Food = { id: string; kind: FoodKind; category: Category };
export type Character = {
  id: string;
  name: string;
  category: Category;
  secondaryCategory?: Category;
  diaryIds?: string[];
};
export type DemoState = {
  nickname: string;
  bearName: string;
  growth: number;
  diaries: Diary[];
  food: Food[];
  rewardedDates: string[];
  characters: Character[];
  family: string[];
  aiAllowed: boolean;
  memoryAllowed: boolean;
  memoryCache?: Record<string, string>;
  notifications: boolean;
  reminderTime: string;
  currentDiaryIds: string[];
  personalityCounts: Record<Category, number>;
  feedingHistory: Category[];
};
export const today = () => {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};
const key = "harugom-ui-preview-v1";
export const DEFAULT_BEAR_NAME = "몽실이";
export const emptyPersonality = (): Record<Category, number> => ({
  햇살: 0, 달빛: 0, 지혜: 0, 용기: 0, 사랑: 0,
});
export const validReminderTime = (value: string) =>
  /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
export const initialState: DemoState = {
  nickname: "",
  bearName: "",
  growth: 0,
  diaries: [],
  food: [],
  rewardedDates: [],
  characters: [],
  family: [],
  aiAllowed: false,
  memoryAllowed: false,
  memoryCache: {},
  notifications: false,
  reminderTime: "21:00",
  currentDiaryIds: [],
  personalityCounts: emptyPersonality(),
  feedingHistory: [],
};
export function loadDemo(): DemoState {
  try {
    const data = localStorage.getItem(key);
    if (!data) return { ...initialState };
    const saved = JSON.parse(data) as Partial<DemoState>;
    const diaries = Array.isArray(saved.diaries) ? saved.diaries : [];
    const previousCharacters = Array.isArray(saved.characters) ? saved.characters : [];
    const characters = previousCharacters.map((character) => ({
      ...character,
      // Earlier builds did not track generations. Only a single old human can be
      // safely linked to all historical diaries; never guess for multiple humans.
      diaryIds: character.diaryIds ??
        (previousCharacters.length === 1 ? diaries.map((diary) => diary.id) : []),
    }));
    return {
      ...initialState,
      ...saved,
      diaries,
      characters,
      currentDiaryIds: Array.isArray(saved.currentDiaryIds)
        ? saved.currentDiaryIds : characters.length ? [] : diaries.map((diary) => diary.id),
      personalityCounts: { ...emptyPersonality(), ...(saved.personalityCounts ?? {}) },
      feedingHistory: Array.isArray(saved.feedingHistory) ? saved.feedingHistory : [],
      reminderTime: typeof saved.reminderTime === "string" && validReminderTime(saved.reminderTime)
        ? saved.reminderTime : "21:00",
    };
  } catch {
    return initialState;
  }
}
export function persistDemo(state: DemoState) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    /* preview still works */
  }
}
export function addDiary(
  state: DemoState,
  content: string,
  category: Category,
) {
  const date = today();
  const rewarded = !state.rewardedDates.includes(date);
  const diary: Diary = {
    id: crypto.randomUUID(),
    date,
    content,
    category,
    memoryAllowed: state.memoryAllowed,
  };
  const food: Food = {
    id: crypto.randomUUID(),
    kind: Math.random() < 0.5 ? "마늘" : "쑥",
    category,
  };
  return {
    rewarded,
    diary,
    food,
    state: {
      ...state,
      diaries: [diary, ...state.diaries],
      currentDiaryIds: [...(state.currentDiaryIds ?? []), diary.id],
      food: rewarded ? [...state.food, food] : state.food,
      rewardedDates: rewarded
        ? [...state.rewardedDates, date]
        : state.rewardedDates,
    },
  };
}
export function feedBear(state: DemoState, id: string): DemoState {
  const selected = state.food.find((food) => food.id === id);
  if (!selected || state.growth >= 21) return state;
  const growth = state.growth + 1;
  const feedingHistory = [...(state.feedingHistory ?? []), selected.category];
  const counts = { ...emptyPersonality(), ...(state.personalityCounts ?? {}) };
  counts[selected.category] += 1;
  // Tie-breaking is deterministic: the category first eaten wins if totals tie.
  const ranked = [...categories].sort((a, b) =>
    counts[b] - counts[a] ||
    feedingHistory.indexOf(a) - feedingHistory.indexOf(b)
  );
  const main = ranked[0];
  const secondary = ranked.find((item) => item !== main && counts[item] > 0);
  return {
    ...state,
    growth,
    personalityCounts: counts,
    feedingHistory,
    food: state.food.filter((food) => food.id !== id),
    characters: growth === 21
      ? [
          ...state.characters,
          {
            id: crypto.randomUUID(),
            name: state.bearName.trim() || DEFAULT_BEAR_NAME,
            category: main,
            secondaryCategory: secondary,
            diaryIds: [...(state.currentDiaryIds ?? [])],
          },
        ]
      : state.characters,
  };
}
export const stageName = (growth: number) =>
  growth >= 21
    ? "인간"
    : growth >= 15
      ? "반곰반인간"
      : growth >= 9
        ? "어른곰"
        : growth >= 4
          ? "조금 큰 곰"
          : "아기곰";
