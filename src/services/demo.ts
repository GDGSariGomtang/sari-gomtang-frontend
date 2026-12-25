// Local preview data. Replace this module with the backend API implementation
// after the request/response contract and authentication are confirmed.
export const categories = ["햇살", "달빛", "지혜", "용기", "사랑"] as const;
export type Category = (typeof categories)[number];
export type FoodKind = "마늘" | "쑥";
export type Diary = {
  id: string;
  date: string;
  content: string;
  category: Category;
  memoryAllowed: boolean;
};
export type Food = { id: string; kind: FoodKind; category: Category };
export type Character = { id: string; name: string; category: Category };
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
  notifications: boolean;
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
export const initialState: DemoState = {
  nickname: "",
  bearName: "몽실이",
  growth: 0,
  diaries: [],
  food: [],
  rewardedDates: [],
  characters: [],
  family: [],
  aiAllowed: true,
  memoryAllowed: true,
  notifications: false,
};
export function loadDemo(): DemoState {
  try {
    const data = localStorage.getItem(key);
    return data ? { ...initialState, ...JSON.parse(data) } : initialState;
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
      food: rewarded ? [...state.food, food] : state.food,
      rewardedDates: rewarded
        ? [...state.rewardedDates, date]
        : state.rewardedDates,
    },
  };
}
export function feedBear(state: DemoState, id: string): DemoState {
  if (!state.food.some((food) => food.id === id) || state.growth >= 21)
    return state;
  const growth = state.growth + 1;
  const category = state.food.find((food) => food.id === id)!.category;
  return {
    ...state,
    growth,
    food: state.food.filter((food) => food.id !== id),
    characters:
      growth === 21
        ? [
            ...state.characters,
            { id: crypto.randomUUID(), name: state.bearName, category },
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
