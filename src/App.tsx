import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { screens } from "./screens";
import { AuthForm, WelcomeScreen } from "./components/AuthUI";
import {
  Art,
  Button,
  Card,
  Check,
  FoodIcon,
  Growth,
  Heading,
  Stamp,
} from "./components/UI";
import { GrowthScene } from "./components/GrowthScene";
import {
  addDiary,
  categories,
  DEFAULT_BEAR_NAME,
  feedBear,
  emptyPersonality,
  validReminderTime,
  initialState,
  loadDemo,
  persistDemo,
  stageName,
  today,
} from "./services/demo";
import type { Category, DemoState, Diary, Food } from "./services/demo";
import { recommendAiCategory, generateAiMemory } from "./services/ai";

const routes = [
  "intro",
  "intro/about",
  "intro/consent",
  "intro/nickname",
  "intro/bear-name",
  "home",
  "diaries",
  "diaries/new",
  "diaries/analyzing",
  "diaries/recommendation",
  "diaries/category",
  "diaries/saved",
  "diaries/detail",
  "diaries/edit",
  "diaries/delete",
  "rewards",
  "food",
  "food/feed",
  "growth",
  "evolution",
  "human",
  "memory",
  "memory/diary",
  "memory/settings",
  "egg",
  "egg/hatch",
  "collection",
  "family",
  "family/register",
  "family/place",
  "family/egg",
  "family/decor",
  "settings",
  "settings/notifications",
  "settings/privacy",
  "diaries/analysis-error",
  "rewards/already-received",
  "diaries/empty",
  "login",
  "signup",
];
const experienceMeaning: Record<Category, string> = {
  햇살: "기쁘고 행복했던 순간",
  달빛: "속상하거나 마음이 무거웠던 순간",
  지혜: "새롭게 배우고 깨달았던 순간",
  용기: "두려움을 넘어 도전했던 순간",
  사랑: "누군가와 마음을 나눈 순간",
};

const experienceShort: Record<Category, string> = {
  햇살: "기쁨",
  달빛: "속상함",
  지혜: "배움",
  용기: "도전",
  사랑: "관계",
};

const authScreens = [
  { id: 39, title: "로그인" },
  { id: 40, title: "회원가입" },
];
const defaultNext: Record<number, number> = {
  1: 2,
  2: 3,
  3: 4,
  4: 5,
  5: 6,
  12: 16,
  16: 17,
  20: 21,
  21: 22,
  23: 22,
  24: 22,
  25: 26,
  27: 28,
  29: 30,
  30: 28,
  31: 26,
  32: 28,
  33: 6,
  34: 33,
  35: 33,
  36: 11,
  37: 7,
  38: 8,
};
function currentPage() {
  const path = location.hash.replace(/^#\/?/, "");
  const index = routes.indexOf(path);
  return index < 0 ? 1 : index + 1;
}
function dateLabel(date = today()) {
  return new Date(date + "T12:00:00").toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
}
function App() {
  const [page, setPage] = useState(currentPage);
  const [state, setState] = useState<DemoState>(loadDemo);
  const [draft, setDraft] = useState("");
  const [selectedId, setSelectedId] = useState<string>();
  const [category, setCategory] = useState<Category>();
  const [recommendedCategory, setRecommendedCategory] = useState<Category>();
  const [selectedFood, setSelectedFood] = useState<string>();
  const [lastFood, setLastFood] = useState<Food>();
  const [feedingOpen, setFeedingOpen] = useState(false);
  const [feedingToast, setFeedingToast] = useState("");
  const [feedingAnimation, setFeedingAnimation] = useState(false);
  const feedingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [selectedCharacterId, setSelectedCharacterId] = useState<string>();
  const [nickname, setNickname] = useState(state.nickname);
  const [editingProfile, setEditingProfile] = useState(false);
  const [newBearName, setNewBearName] = useState("");
  const bearName = state.bearName.trim() || DEFAULT_BEAR_NAME;
  const memoryCharacter = state.characters.find((item) => item.id === selectedCharacterId)
    ?? state.characters[state.characters.length - 1];
  const memoryBearName = memoryCharacter?.name ?? bearName;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [month, setMonth] = useState(() => new Date());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(today);
  const [memoryIndex, setMemoryIndex] = useState(0);
  const [memoryLoading, setMemoryLoading] = useState(false);
  const [memoryError, setMemoryError] = useState("");
  const [memoryRetry, setMemoryRetry] = useState(0);
  const [memorySettingsReturn, setMemorySettingsReturn] = useState(22);
  const [familyPick, setFamilyPick] = useState("");
  const [authPreview, setAuthPreview] = useState(false);
  // Public demo tools are intentionally hidden by default, but can be enabled
  // with ?demoTools=1 for a presenter. All demo data lives in this browser.
  const showDemoTools = import.meta.env.DEV ||
    new URLSearchParams(window.location.search).get("demoTools") === "1";
  const contentRef = useRef<HTMLElement>(null);
  const bearNameInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => () => {
    if (feedingTimer.current) clearTimeout(feedingTimer.current);
  }, []);
  const selectedDiary =
    state.diaries.find((item) => item.id === selectedId) ?? state.diaries[0];
  const characterDiaryIds = memoryCharacter?.diaryIds ?? [];
  const memoryDiaries = state.memoryAllowed && memoryCharacter
    ? state.diaries.filter((item) =>
      item.memoryAllowed && characterDiaryIds.includes(item.id))
    : [];
  const memory = memoryDiaries[memoryIndex % Math.max(memoryDiaries.length, 1)];
  const memoryEnabledCount = state.diaries.filter((item) => item.memoryAllowed).length;
  const memoryKey = memoryCharacter && memory
    ? memoryCharacter.id + ":" + memory.id : "";
  const availableFood =
    state.food.find((item) => item.id === selectedFood) ?? state.food[0];
  const screen = screens.find((item) => item.id === page);
  const title = page === 4 ? "내 별명" : [16, 18].includes(page)
    ? "먹이 가방" : screen?.title ?? (page === 39 ? "로그인" : "회원가입");
  const subtitle = page === 18
    ? "소중한 경험을 " + bearName + "에게"
    : page === 22
      ? memoryBearName + "의 기억"
      : page === 10
        ? ""
        : page === 13 && selectedDiary
          ? selectedDiary.date + " · " + selectedDiary.category + "의 하루"
          : screen?.subtitle;
  const patch = (values: Partial<DemoState>) =>
    setState((previous) => {
      const next = { ...previous, ...values };
      // 기억 동의 철회 시 캐시 삭제. 수정/삭제된 일기의 캐시도 제거.
      if (values.memoryAllowed === false) return { ...next, memoryCache: {} };
      if (values.diaries) {
        const validIds = new Set(previous.diaries.filter((old) => {
          const updated = values.diaries?.find((d) => d.id === old.id);
          return updated && updated.content === old.content
            && updated.date === old.date
            && updated.memoryAllowed && old.memoryAllowed;
        }).map((item) => item.id));
        next.memoryCache = Object.fromEntries(
          Object.entries(previous.memoryCache ?? {}).filter(([cacheKey]) =>
            validIds.has(cacheKey.slice(cacheKey.lastIndexOf(":") + 1)))
        );
      }
      return next;
    });

  useEffect(() => {
    persistDemo(state);
  }, [state]);
  useEffect(() => {
    const handle = () => {
      setPage(currentPage());
      setError("");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", handle);
    return () => window.removeEventListener("hashchange", handle);
  }, []);
  useEffect(() => {
    if (page === 7) {
      setMonth(new Date());
      setSelectedCalendarDate(today());
    }
  }, [page]);

  function go(next: number) {
    if (page === 5 && next === 6) {
      const enteredName = (bearNameInputRef.current?.value ?? state.bearName).trim() || DEFAULT_BEAR_NAME;
      const nextState = { ...state, bearName: enteredName };
      setState(nextState);
      persistDemo(nextState);
    }
    setError("");
    setPage(next);
    location.hash = "/" + routes[next - 1];
    window.scrollTo(0, 0);
    contentRef.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (page !== 9) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const suggestion = await recommendAiCategory(draft, controller.signal);
        if (controller.signal.aborted) return;
        setRecommendedCategory(suggestion);
        setCategory(suggestion);
        go(10);
      } catch {
        if (controller.signal.aborted) return;
        go(36); // 연결 실패 시 카테고리 직접 선택
        setError("AI 연결에 실패했어요. 카테고리를 직접 선택해 주세요.");
      }
    })();
    return () => controller.abort();
  }, [page]);

  // 데모에서 인간으로 성장한 뒤 처음 보는 일기는 Gemini로 회상하고 결과를 캐시합니다.
  useEffect(() => {
    const diary = memory;
    const evolved = Boolean(memoryCharacter);
    if (page !== 22 || !evolved || !memoryCharacter || !state.memoryAllowed ||
        !diary?.memoryAllowed || state.memoryCache?.[memoryKey]) return;

    const controller = new AbortController();
    setMemoryError("");
    setMemoryLoading(true);
    void generateAiMemory(diary, memoryBearName, controller.signal)
      .then((text) => {
        if (controller.signal.aborted) return;
        setState((previous) => {
          // 생성 도중 삭제/수정되었거나 동의가 철회된 일기는 저장하지 않음.
          const stillValid = previous.memoryAllowed && previous.diaries.some((item) =>
            item.id === diary.id && item.content === diary.content &&
            item.date === diary.date && item.memoryAllowed);
          return stillValid
            ? { ...previous, memoryCache: { ...(previous.memoryCache ?? {}), [memoryKey]: text } }
            : previous;
        });
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setMemoryError(
          err instanceof Error ? err.message : "기억 생성에 실패했어요.");
      })
      .finally(() => { if (!controller.signal.aborted) setMemoryLoading(false); });
    return () => controller.abort();
  }, [page, memory?.id, memory?.content, memory?.date,
      state.memoryAllowed, state.growth, state.characters.length,
      state.memoryCache, memoryBearName, memoryCharacter?.id, memoryKey, memoryRetry]);

  function newDiary() {
    setDraft("");
    setSelectedId(undefined);
    setCategory(undefined);
    setRecommendedCategory(undefined);
    go(8);
  }
  function openDiary(diary: Diary) {
    setSelectedId(diary.id);
    setDraft(diary.content);
    setCategory(diary.category);
    go(13);
  }
  function saveDiary() {
    if (!draft.trim()) {
      setError("일기를 먼저 작성해 주세요.");
      return;
    }
    if (!category) {
      setError("경험 카테고리를 선택해 주세요.");
      return;
    }
    const result = addDiary(state, draft.trim(), category);
    setState(result.state);
    setSelectedId(result.diary.id);
    setLastFood(result.rewarded ? result.food : undefined);
    go(result.rewarded ? 12 : 37);
  }
  function updateDiary() {
    if (!selectedDiary || !draft.trim() || !category) {
      setError("수정할 일기 내용을 입력해 주세요.");
      return;
    }
    patch({
      diaries: state.diaries.map((item) =>
        item.id === selectedDiary.id
          ? { ...item, content: draft.trim(), category }
          : item,
      ),
    });
    go(13);
  }
  function feed() {
    if (!availableFood || feedingAnimation || state.growth >= 21) return;
    const foodId = availableFood.id;
    setFeedingAnimation(true);
    feedingTimer.current = setTimeout(() => {
      const updated = feedBear(state, foodId);
      setState(updated);
      setFeedingAnimation(false);
      setSelectedFood(undefined);
      setFeedingOpen(false);
      feedingTimer.current = null;
      if (updated.growth === 21) {
        setSelectedCharacterId(updated.characters[updated.characters.length - 1]?.id);
        setMemoryIndex(0);
        setFeedingToast("");
        go(20);
      } else {
        setFeedingToast("한 뼘 더 자랐어요! 🌱");
        if (page !== 17) go(17);
      }
    }, 850);
  }
  function hatchNewBear() {
    const name = newBearName.trim();
    if (!name) {
      setError("새로 태어난 곰의 이름을 지어 주세요.");
      return;
    }
    if (feedingTimer.current) clearTimeout(feedingTimer.current);
    setState((previous) => ({
      ...previous,
      growth: 0,
      bearName: name,
      currentDiaryIds: [],
      personalityCounts: emptyPersonality(),
      feedingHistory: [],
    }));
    setFeedingAnimation(false);
    setSelectedFood(undefined);
    setFeedingOpen(false);
    setFeedingToast("");
    setNewBearName("");
    go(6);
  }
  function reset() {
    setState({ ...initialState });
    persistDemo(initialState);
    setDraft("");
    setEmail("");
    setPassword("");
    setRecommendedCategory(undefined);
    setMemoryIndex(0);
    setMemorySettingsReturn(22);
    setFamilyPick("");
    setMonth(new Date());
    setSelectedCalendarDate(today());
    setSelectedId(undefined);
    setCategory(undefined);
    setLastFood(undefined);
    setSelectedFood(undefined);
    setFeedingOpen(false);
    setFeedingAnimation(false);
    if (feedingTimer.current) clearTimeout(feedingTimer.current);
    setFeedingToast("");
    setSelectedCharacterId(undefined);
    setNewBearName("");
    setNickname("");
    setEditingProfile(false);
    setAuthPreview(false);
    go(1);
  }
  const button = (label: ReactNode, next: number, secondary = false) => (
    <Button secondary={secondary} onClick={() => go(next)}>
      {label}
    </Button>
  );
  const cards = (start = 0) =>
    screen?.cards.slice(start).map(([heading, description], index) => (
      <Card key={index} title={heading}>
        {description}
      </Card>
    ));
  const art = () =>
    screen?.art && <Art kind={screen.art.kind} height={screen.art.height} />;
  const categoryChoices = () => (
    <div className="stamp-list" role="group" aria-label="경험 카테고리">
      {categories.map((item) => (
        <button
          key={item}
          className={"stamp-choice " + (item === category ? "selected" : "")}
          aria-pressed={item === category}
          onClick={() => setCategory(item)}
        >
          <Stamp category={item} size={52} />
          <span>{item}</span>
          <small className="category-hint">{experienceShort[item]}</small>
        </button>
      ))}
    </div>
  );
  const diaryText = (editable: boolean) => {
    const currentCategory = editable ? category : selectedDiary?.category;
    return (
      <>
        <div className="date">
          {dateLabel(editable && page === 8 ? today() : selectedDiary?.date)}
        </div>
        <section className="diary-editor">
          <label className="field-label" htmlFor={editable ? "diary-input" : undefined}>
            {editable ? "오늘은 어떤 하루였나요?" : "그날의 기록"}
          </label>
          {editable ? (
            <textarea
              id="diary-input"
              className="field"
              placeholder="오늘의 마음을 자유롭게 적어 보세요."
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
          ) : (
            <div className="diary-body">
              {selectedDiary?.content || "아직 작성된 일기가 없어요."}
            </div>
          )}
        </section>
        {!editable && currentCategory && (
          <div className="diary-category">
            <Stamp category={currentCategory} size={32} />
            <span>{currentCategory} · {experienceMeaning[currentCategory]}</span>
          </div>
        )}
      </>
    );
  };
  function renderCalendar() {
    const year = month.getFullYear();
    const m = month.getMonth();
    const first = new Date(year, m, 1).getDay();
    const count = new Date(year, m + 1, 0).getDate();
    const prefix = [year, String(m + 1).padStart(2, "0")].join("-");
    const monthlyDiaries = state.diaries.filter((item) => item.date.startsWith(prefix));
    const selectedDateDiaries = monthlyDiaries.filter(
      (item) => item.date === selectedCalendarDate,
    );
    const changeMonth = (delta: number) => {
      const next = new Date(year, m + delta, 1);
      setMonth(next);
      setSelectedCalendarDate([
        next.getFullYear(),
        String(next.getMonth() + 1).padStart(2, "0"),
        "01",
      ].join("-"));
    };
    return (
      <>
        <div className="calendar">
          <div className="calendar-head">
            <button aria-label="이전 달" onClick={() => changeMonth(-1)}>‹</button>
            <strong>{year}년 {m + 1}월</strong>
            <button aria-label="다음 달" onClick={() => changeMonth(1)}>›</button>
          </div>
          <div className="calendar-grid">
            {["일", "월", "화", "수", "목", "금", "토"].map((day) => (
              <span key={day} className="weekday">{day}</span>
            ))}
            {Array.from({ length: first }, (_, index) => (
              <span key={"blank" + index} />
            ))}
            {Array.from({ length: count }, (_, index) => {
              const day = index + 1;
              const date = prefix + "-" + String(day).padStart(2, "0");
              const dayDiaries = monthlyDiaries.filter((item) => item.date === date);
              return (
                <button
                  type="button"
                  key={day}
                  className={
                    "day " +
                    (dayDiaries.length ? "recorded " : "") +
                    (date === today() ? "today " : "") +
                    (date === selectedCalendarDate ? "chosen" : "")
                  }
                  aria-label={date + (dayDiaries.length ? " 일기 " + dayDiaries.length + "개" : "")}
                  aria-pressed={date === selectedCalendarDate}
                  onClick={() => setSelectedCalendarDate(date)}
                >
                  <span>{day}</span>
                  {dayDiaries.length > 0 && <span className="calendar-stamps">
                    {dayDiaries.slice(0, 2).map((item) =>
                      <Stamp key={item.id} category={item.category} size={dayDiaries.length > 1 ? 17 : 23} />
                    )}
                    {dayDiaries.length > 2 && <small>+{dayDiaries.length - 2}</small>}
                  </span>}
                </button>
              );
            })}
          </div>
        </div>
        <div className="archive-head">
          <strong>{selectedCalendarDate.startsWith(prefix)
            ? selectedCalendarDate.slice(5).replace("-", "월 ") + "일"
            : "날짜를 선택해 주세요"}</strong>
          <span>{selectedDateDiaries.length ? selectedDateDiaries.length + "개의 일기" : "비어 있는 하루"}</span>
        </div>
        {selectedDateDiaries.length ? (
          selectedDateDiaries.map((item) => (
            <Card
              key={item.id}
              title={item.category + " · 오늘의 기억"}
              onClick={() => openDiary(item)}
            >
              {item.content.length > 75 ? item.content.slice(0, 75) + "…" : item.content}
            </Card>
          ))
        ) : (
          <div className="hint-pill">
            🌱 아직 이 날짜에 남긴 기록이 없어요.
          </div>
        )}
        {monthlyDiaries.length > selectedDateDiaries.length && (
          <details className="diary-archive">
            <summary>
              <strong>이달의 다른 일기</strong>
              <span>{monthlyDiaries.length}개 보기 ⌄</span>
            </summary>
            {monthlyDiaries.map((item) => (
              <Card key={item.id} title={item.date.slice(5).replace("-", "/") + " · " + item.category}
                onClick={() => openDiary(item)}>
                {item.content.slice(0, 55)}{item.content.length > 55 ? "…" : ""}
              </Card>
            ))}
          </details>
        )}
        <Button onClick={newDiary}>✎ 오늘 일기 쓰기</Button>
      </>
    );
  }
  function renderFood() {
    const groups = categories.flatMap((foodCategory) =>
      (["마늘", "쑥"] as const).map((kind) => {
        const items = state.food.filter(
          (item) => item.kind === kind && item.category === foodCategory,
        );
        return { key: kind + foodCategory, kind, category: foodCategory, items };
      }),
    ).filter((group) => group.items.length > 0);

    return (
      <>
        <div className="food-intro">
          <GrowthScene growth={state.growth} height={205} />
          <div>
            <strong>오늘도 한 입, 한 뼘 🌱</strong>
            <span>{bearName}에게 소중한 하루를 전해 주세요.</span>
          </div>
        </div>
        <div className="inventory-title">
          <strong>내 먹이</strong>
          <span>총 {state.food.length}개</span>
        </div>
        {groups.length ? (
          <div className="food-inventory">
            {groups.map((group) => (
              <button
                key={group.key}
                className={"food-item " + (availableFood?.id === group.items[0].id ? "selected" : "")}
                disabled={state.growth >= 21}
                onClick={() => {
                  setSelectedFood(group.items[0].id);
                  setFeedingToast("");
                  setFeedingOpen(true);
                }}
              >
                <FoodIcon kind={group.kind} category={group.category} size={48} />
                <strong>{group.category} {group.kind}</strong>
                <span>×{group.items.length}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="empty-note">
            <span aria-hidden="true">🌿</span>
            <strong>아직 먹이가 없어요</strong>
            <small>오늘의 일기를 적으면 작은 선물이 찾아와요.</small>
          </div>
        )}
        {state.growth >= 21 && <p className="success-note">성장 완료! 기억을 들으러 가 볼까요?</p>}
        {feedingToast && state.growth < 21 && <p className="success-note" role="status">{feedingToast}</p>}
        <Growth value={state.growth} />
        {state.growth >= 21 ? (
          <Button onClick={() => go(22)}>✦ 기억 들으러 가기</Button>
        ) : groups.length ? (
          <p className="muted-note">먹이를 선택하면 바로 먹여 줄 수 있어요.</p>
        ) : (
          <Button onClick={newDiary}>✎ 일기 쓰러 가기</Button>
        )}
        {feedingOpen && availableFood && (
          <div className="feed-overlay" role="presentation" onMouseDown={(event) => {
            if (event.target === event.currentTarget) setFeedingOpen(false);
          }}>
            <div className="feed-sheet" role="dialog" aria-modal="true" aria-labelledby="feed-dialog-title">
              <button className="sheet-close" aria-label="닫기" onClick={() => setFeedingOpen(false)}>×</button>
              <div className={"sheet-art " + (feedingAnimation ? "is-feeding" : "")}>
                <FoodIcon kind={availableFood.kind} category={availableFood.category} size={82} />
              </div>
              <h2 id="feed-dialog-title">{availableFood.category} {availableFood.kind} 먹이기</h2>
              <p>한 입 먹으면 조금 더 성장해요.</p>
              {feedingAnimation && <div className="feed-wait" role="status">냠냠! 맛있게 먹는 중…</div>}
              <Button disabled={feedingAnimation} onClick={feed}>{feedingAnimation ? "먹고 있어요…" : "먹이 주기"}</Button>
              <Button secondary disabled={feedingAnimation} onClick={() => setFeedingOpen(false)}>나중에 줄래요</Button>
            </div>
          </div>
        )}
      </>
    );
  }
  function renderPage(): ReactNode {
    switch (page) {
      case 1:
        return <WelcomeScreen onStart={() => go(39)} onLogin={() => go(39)} />;
      case 2:
        return (
          <>
            <GrowthScene growth={0} height={242} />
            <div className="onboarding-story">
              <strong>나의 하루가 곰의 하루가 돼요.</strong>
              <div className="story-steps">
                <span>✎ 일기 쓰기</span>
                <b>›</b>
                <span>🌱 먹이 주기</span>
                <b>›</b>
                <span>✦ 기억 나누기</span>
              </div>
              <p>하루 한 번 먹이를 주고, 21개의 경험을 모으면 곰이 사람으로 성장해요.</p>
            </div>
            <Button onClick={() => go(3)}>다음</Button>
          </>
        );
      case 3:
        return (
          <>
            <div className="section-intro">일기 분석과 기억 회상을 직접 선택할 수 있어요.</div>
            <Check
              label="AI 경험 추천"
              description="일기를 읽고 경험 도장을 추천해요."
              checked={state.aiAllowed}
              onChange={(value) => patch({ aiAllowed: value })}
            />
            <Check
              label="기억 회상"
              description="내가 허용한 일기에서 이야기를 만들어요."
              checked={state.memoryAllowed}
              onChange={(value) => patch({ memoryAllowed: value })}
            />
            <p className="muted-note">내 일기는 기본 비공개이며, 동의는 나중에 변경할 수 있어요.</p>
            <Button onClick={() => go(4)}>계속하기</Button>
          </>
        );
      case 4:
      case 5:
        return (
          <>
            <GrowthScene growth={0} height={242} />
            <div className="name-form">
              <label className="field-label" htmlFor="nickname-input">
                {page === 4 ? "어떻게 불러드릴까요?" : "곰에게 이름을 지어주세요"}
              </label>
              <input
                id="nickname-input"
                key={page}
                ref={page === 5 ? bearNameInputRef : undefined}
                className="field"
                placeholder={page === 4 ? "예: 해솔" : "예: 몽실이"}
                value={page === 4 ? nickname : state.bearName}
                onChange={(event) =>
                  page === 4
                    ? setNickname(event.target.value)
                    : patch({ bearName: event.target.value })
                }
                maxLength={20}
              />
              <p className="muted-note">
                {page === 4
                  ? "별명은 나중에 바꿀 수 있어요."
                  : "언제든 이름을 바꿀 수 있어요."}
              </p>
            </div>
            <Button
              onClick={() => {
                if (page === 4) {
                  patch({ nickname: nickname.trim() });
                  if (editingProfile) {
                    setEditingProfile(false);
                    go(33);
                  } else go(5);
                } else {
                  go(6);
                }
              }}
            >
              {page === 4 ? (editingProfile ? "별명 저장하기" : "다음") : "함께 시작하기"}
            </Button>
          </>
        );
      case 6:
        return (
          <>
            <div className="hero-label">
              <div className="home-greeting">
                <span className="eyebrow">오늘도 반가워요 🌿</span>
                <strong>{bearName}의 작은 하루</strong>
              </div>
              <button className="balance" aria-label="먹이 가방" onClick={() => go(17)}>
                <Stamp category="햇살" size={38} />
                {state.food.length}
              </button>
            </div>
            <div className="hero-art">
              <GrowthScene growth={state.growth} height={214} />
              <span className="hero-art-note">오늘의 기록이 {bearName}의 마음이 돼요 ✦</span>
            </div>
            <div className="bear-summary">
              <div>
                <strong>{bearName}</strong>
                <small>함께 채우는 21개의 하루</small>
              </div>
              <span className="stage-pill">{stageName(state.growth)}</span>
            </div>
            <Growth value={state.growth} onClick={() => go(19)} />
            <div className="row">
              <Button onClick={newDiary}>✎ 일기 쓰기</Button>
              {button("먹이 주기", 17, true)}
            </div>
            {state.growth >= 21 && button("✦ 기억 들어보기", 22)}
          </>
        );
      case 7:
        return renderCalendar();
      case 8:
        return (
          <>
            {diaryText(true)}
            <p className="muted-note">🌱 첫 일기에만 먹이 1개를 받을 수 있어요.</p>
            <div className="diary-actions">
              <Button
                disabled={!draft.trim()}
                onClick={() => {
                  setRecommendedCategory(undefined);
                  setCategory(undefined);
                  // Explicit action opts this diary into an AI request.
                  go(9);
                }}
              >
                ✨ AI에게 경험 추천받기
              </Button>
              <Button
                secondary
                disabled={!draft.trim()}
                onClick={() => {
                  setRecommendedCategory(undefined);
                  setCategory(undefined);
                  go(11);
                }}
              >
                내가 직접 선택하기
              </Button>
            </div>
            <p className="muted-note center-note">
              AI 추천을 누르면 작성한 일기 내용이 Gemini로 전송돼요.
            </p>
          </>
        );
      case 9:
        return (
          <>
            {art()}
            <div className="loading" />
            {cards()}
            <div className="notice">
              AI가 일기를 분석하고 있어요.
            </div>
            {button("직접 선택하기", 36, true)}
          </>
        );
      case 10:
      case 11:
        return (
          <>
            <div className="category-guide">
              <span className="eyebrow">{page === 10 ? "✦ AI가 추천한 오늘의 경험" : "오늘의 경험"}</span>
              <strong>{category ? category + " · " + experienceMeaning[category] : "가장 기억에 남는 순간은?"}</strong>
              <p>오늘의 마음에 가장 가까운 도장을 선택해 주세요.</p>
              <p className="muted-note">도장은 경험을 뜻해요. 마늘·쑥 먹이는 저장 후 받아요.</p>
            </div>
            {categoryChoices()}
            <Button disabled={!category} onClick={saveDiary}>일기 저장하기</Button>
            <p className="muted-note center-note">{page === 10 ? "AI 추천이 달라도 직접 바꿀 수 있어요." : "선택한 경험에 맞춰 일기를 기록해요."}</p>
          </>
        );
      case 12:
        return (
          <>
            <div className="reward-celebrate">
              <span className="eyebrow">오늘의 기록 완료 ✨</span>
              <h2>작은 선물이 도착했어요!</h2>
              <div className="reward-food">
                {lastFood ? (
                  <FoodIcon kind={lastFood.kind} category={lastFood.category} size={96} />
                ) : (
                  <Art kind="egg" height={96} />
                )}
              </div>
              <strong>{lastFood ? lastFood.category + " " + lastFood.kind + " ×1" : "오늘의 작은 선물"}</strong>
              <p>오늘의 마음이 {bearName}에게 전해질 거예요.</p>
            </div>
            <Button onClick={() => go(17)}>먹이 주러 가기</Button>
            <Button secondary onClick={() => go(7)}>일기장으로 돌아가기</Button>
          </>
        );
      case 16:
        return renderFood();
      case 13:
        return (
          <>
            {diaryText(false)}
            {selectedDiary && (
              <>
                <div className="row">
                  <Button onClick={() => {
                    setDraft(selectedDiary.content);
                    setCategory(selectedDiary.category);
                    go(14);
                  }}>일기 수정</Button>
                  {button("삭제하기", 15, true)}
                </div>
                <Check
                  label="기억에 이 일기 사용"
                  checked={selectedDiary.memoryAllowed}
                  onChange={(value) =>
                    patch({
                      diaries: state.diaries.map((item) =>
                        item.id === selectedDiary.id
                          ? { ...item, memoryAllowed: value }
                          : item,
                      ),
                    })
                  }
                />
              </>
            )}
            {button("일기 보관함", 7, true)}
          </>
        );
      case 14:
        return (
          <>
            {diaryText(true)}
            {categoryChoices()}
            <Button disabled={!draft.trim() || !category} onClick={updateDiary}>
              수정 완료
            </Button>
            {button("취소", 13, true)}
          </>
        );
      case 15:
        return (
          <>
            <div className="delete-confirm">
              <strong>이 일기를 삭제할까요?</strong>
              <p>삭제한 기록은 기억 회상에서도 제외돼요. 이미 받은 먹이는 유지돼요.</p>
            </div>
            <Button
              disabled={!selectedDiary}
              onClick={() => {
                patch({ diaries: state.diaries.filter((item) => item.id !== selectedDiary?.id) });
                setSelectedId(undefined);
                go(7);
              }}
            >
              일기 삭제하기
            </Button>
            {button("돌아가기", 13, true)}
          </>
        );
      case 17:
      case 18:
        return renderFood();
      case 19:
        return (
          <>
            <GrowthScene growth={state.growth} height={227} />
            <div className="growth-explainer">
              <strong>한 입씩, 사람에 가까워져요</strong>
              <p>하루의 경험을 담은 먹이를 줄 때마다 곰이 조금씩 성장해요.</p>
            </div>
            <Growth value={state.growth} />
            <div className="stage-list" aria-label="곰의 성장 단계">
              {[0, 4, 9, 15, 21].map((value) => (
                <div
                  key={value}
                  className={"stage " + (state.growth >= value ? "reached" : "")}
                >
                  <strong>{value}개</strong>
                  {stageName(value)}
                </div>
              ))}
            </div>
            <Button onClick={() => go(6)}>우리 곰 보러 가기</Button>
            {state.growth >= 21 && button("기억 들으러 가기", 22, true)}
          </>
        );
      case 20:
      case 21:
        return (
          <>
            <Art kind="human" height={255} />
            <div className="evolved-message">
              <span className="eyebrow">21개의 경험을 모았어요 ✦</span>
              <h2>{bearName}의 새로운 모습!</h2>
              <p>함께 기록한 하루들이 소중한 기억으로 남았어요.</p>
              {state.characters.length > 0 && <div className="evolved-traits">
                <span>주 성향 · {state.characters[state.characters.length - 1].category}</span>
                {state.characters[state.characters.length - 1].secondaryCategory &&
                  <span>부 성향 · {state.characters[state.characters.length - 1].secondaryCategory}</span>}
              </div>}
            </div>
            {button(page === 20 ? bearName + " 만나기" : "✦ 기억 들어보기", defaultNext[page])}
            {page === 21 && button("새로운 알 받기", 25, true)}
          </>
        );
      case 22: {
        const evolved = Boolean(memoryCharacter);
        const activeMemoryIndex = memoryDiaries.length
          ? memoryIndex % memoryDiaries.length
          : 0;
        return (
          <>
            <div className="memory-character"><Art kind="human" height={194}/><span>{memoryBearName}과 다시 만나는 하루</span></div>
            {evolved && state.memoryAllowed && memoryDiaries.length > 0 && (
              <>
                <span className="memory-kicker">✦ 다시 만나는 하루 · {memoryDiaries.length}개의 기록</span>
                <div className="memory-picker" role="group" aria-label="기억 선택">
                  {memoryDiaries.map((item, index) => (
                    <button
                      key={item.id}
                      type="button"
                      className={"memory-chip " + (activeMemoryIndex === index ? "is-active" : "")}
                      aria-pressed={activeMemoryIndex === index}
                      onClick={() => {
                        setMemoryError("");
                        setMemoryIndex(index);
                      }}
                    >
                      <Stamp category={item.category} size={29} />
                      <span>{item.date.slice(5).replace("-", "/")}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="memory-story speech-story" aria-live="polite">
              <strong>✦ {memoryBearName}의 이야기</strong>
              <p>
                {!evolved
                  ? "곰이 인간으로 성장하면 함께한 하루들을 기억해요."
                  : !state.memoryAllowed
                    ? "기억 사용 설정을 켜면 이야기를 들을 수 있어요."
                    : !memory
                      ? "아직 함께 떠올릴 기록이 없어요."
                      : state.memoryCache?.[memoryKey]
                        ? state.memoryCache[memoryKey]
                        : memoryLoading
                          ? "그날의 기록을 천천히 떠올리고 있어요…"
                          : memoryError || "기억을 준비하고 있어요."}
              </p>
            </div>
            {memory && evolved && state.memoryAllowed && (
              <button
                type="button"
                className="memory-source"
                onClick={() => {
                  setSelectedId(memory.id);
                  go(23);
                }}
              >
                ↗ {memory.date} 기록 다시 읽기
              </button>
            )}
            {memoryError && memory && evolved && (
              <Button onClick={() => setMemoryRetry((value) => value + 1)}>
                다시 시도하기
              </Button>
            )}
            <div className="row">
              <Button secondary onClick={() => { setMemorySettingsReturn(22); go(24); }}>기억 설정</Button>
              {state.growth >= 21 && button("새로운 알", 25, true)}
            </div>
          </>
        );
      }
      case 23:
        return (
          <>
            {diaryText(false)}
            {button("기억으로 돌아가기", 22)}
          </>
        );
      case 24:
        return (
          <>
            <div className="settings-explain">
              <strong>어떤 하루를 기억하게 할까요?</strong>
              <p>내가 허용한 일기만 인간이 된 곰의 회상에 사용해요. 언제든 변경할 수 있어요.</p>
            </div>
            <div className="setting-simple">
              <label htmlFor="memory-master">
                <span><strong>기억 회상 사용</strong><small>{state.memoryAllowed ? "사용 중" : "사용 안 함"}</small></span>
                <input id="memory-master" type="checkbox" checked={state.memoryAllowed}
                  onChange={(e) => patch({ memoryAllowed: e.target.checked })} />
              </label>
            </div>
            <div className="inventory-title"><strong>기억에 사용할 일기</strong><span>{memoryEnabledCount} / {state.diaries.length}개 선택</span></div>
            {state.diaries.length ? (
              <div className="memory-permissions">
                {state.diaries.map((item) => (
                  <label key={item.id} className={"memory-permission " + (item.memoryAllowed ? "enabled" : "")}>
                    <Stamp category={item.category} size={36}/>
                    <span className="permission-content">
                      <strong>{item.date.slice(5).replace("-", "월 ") + "일"} · {item.category}</strong>
                      <small>{item.content.slice(0, 52)}{item.content.length > 52 ? "…" : ""}</small>
                    </span>
                    <input type="checkbox" aria-label={item.date + " 기억 사용"}
                      checked={item.memoryAllowed}
                      disabled={!state.memoryAllowed}
                      onChange={(event) => patch({
                        diaries: state.diaries.map((old) => old.id === item.id
                          ? { ...old, memoryAllowed: event.target.checked } : old),
                      })} />
                  </label>
                ))}
              </div>
            ) : <p className="muted-note">아직 작성한 일기가 없어요.</p>}
            <p className="muted-note">기억 회상을 끄면 저장된 회상 문장이 삭제돼요. 일기 원본은 그대로 남아요.</p>
            <Button onClick={() => go(memorySettingsReturn)}>설정 마치기</Button>
          </>
        );
      case 25:
        return (
          <div className="egg-experience">
            <Art kind="egg" height={235} />
            <h2>새로운 만남이 기다려요</h2>
            <p>첫 번째 곰과의 기억은 남겨두고, 새로운 친구와 또 다른 하루를 시작해요.</p>
            <Button onClick={() => { setNewBearName(""); go(26); }}>알 열어보기</Button>
          </div>
        );
      case 26:
        return (
          <>
            <div className="egg-experience">
              <GrowthScene growth={0} height={217} />
              <h2>작은 곰이 태어났어요!</h2>
              <p>새 친구에게 직접 이름을 선물해 주세요.</p>
            </div>
            <div className="name-form">
              <label className="field-label" htmlFor="next-bear-name">새 곰의 이름</label>
              <input id="next-bear-name" className="field" maxLength={20}
                placeholder="예: 보리" value={newBearName}
                onChange={(event) => { setNewBearName(event.target.value); setError(""); }} />
              <p className="muted-note">이전 친구의 이름과 기억은 도감에 그대로 보관돼요.</p>
            </div>
            <Button disabled={!newBearName.trim()} onClick={hatchNewBear}>
              {newBearName.trim() ? "함께 시작하기" : "이름을 지어 주세요"}
            </Button>
          </>
        );
      case 27: {
        const characters = state.characters;
        return (
          <>
            <div className="collection-cover">
              <Art kind={characters.length ? "human" : "bear"} height={229} />
              <div className="cover-caption">
                <span className="eyebrow">OUR STORIES</span>
                <strong>{characters.length ? characters.length + "명의 성장 이야기" : "첫 번째 이야기를 기다려요"}</strong>
              </div>
            </div>
            {characters.length ? (
              <div className="character-grid">
                {characters.map((item) => (
                  <button key={item.id} className="character-tile" onClick={() => {
                    setSelectedCharacterId(item.id);
                    setMemoryIndex(0);
                    go(22);
                  }}>
                    <div className="character-icon"><Stamp category={item.category} size={48} /></div>
                    <strong>{item.name}</strong>
                    <span>{item.category} · {item.secondaryCategory ?? "성장 완료"}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="empty-note">
                <span aria-hidden="true">🐻</span>
                <strong>아직 완성된 친구가 없어요</strong>
                <small>일기를 쓰고 곰을 키우면 이곳에 기록돼요.</small>
              </div>
            )}
            {characters.length === 0 && <Button onClick={() => go(6)}>우리 곰 만나기</Button>}
          </>
        );
      }
      case 28: {
        const residents = state.characters.filter((item) => state.family.includes(item.id));
        const unplaced = state.characters.filter((item) => !state.family.includes(item.id));
        return (
          <>
            <div className="family-home">
              <span className="family-roof" aria-hidden="true">⌂</span>
              <strong>기억이 모이는 작은 집</strong>
              <p>{residents.length ? "함께 자란 친구들이 살고 있어요." : "아직 집이 조용해요. 첫 친구를 맞이해 볼까요?"}</p>
              <div className="family-portraits">
                {residents.length ? residents.map((item) => (
                  <button type="button" className="family-resident" key={item.id}
                    onClick={() => { setSelectedCharacterId(item.id); setMemoryIndex(0); go(22); }}>
                    <div className="resident-avatar"><Stamp category={item.category} size={44} /></div>
                    <strong>{item.name}</strong>
                    <small>기억 듣기 ›</small>
                  </button>
                )) : <span className="family-vacant">🌿 곰이 인간이 되면 이곳으로 초대할 수 있어요</span>}
              </div>
            </div>
            {unplaced.length ? (
              <Button onClick={() => { setFamilyPick(""); go(29); }}>+ 친구 가족으로 맞이하기</Button>
            ) : (
              <p className="muted-note center-note">{state.characters.length
                ? "함께할 새 친구가 생기면 이곳에 초대할 수 있어요."
                : "우리 곰이 성장하면 가족의 집에 초대해 보세요."}</p>
            )}
            <div className="family-progress">
              <div className="family-progress-top">
                <strong>특별한 알</strong>
                <span>{Math.min(residents.length, 2)} / 2명</span>
              </div>
              <progress value={Math.min(residents.length, 2)} max={2} />
              <p>{residents.length >= 2
                ? "두 친구가 모였어요! 특별한 알의 이야기를 확인해 보세요."
                : "인간이 된 친구 두 명을 모으면 특별한 알의 이야기가 열려요."}</p>
              <button className="inline-arrow" onClick={() => go(31)}>
                특별한 알 알아보기 ›
              </button>
            </div>
            <button className="inline-arrow secondary-link" onClick={() => go(32)}>집 꾸미기 · 준비 중 ›</button>
          </>
        );
      }
      case 29: {
        const unplaced = state.characters.filter((item) => !state.family.includes(item.id));
        return (
          <>
            <div className="section-intro">집으로 초대할 친구를 골라 주세요.</div>
            {unplaced.length ? (
              <div className="character-list">
                {unplaced.map((item) => (
                  <button
                    key={item.id}
                    className={"character-row " + (familyPick === item.id ? "selected" : "")}
                    aria-pressed={familyPick === item.id}
                    onClick={() => setFamilyPick(item.id)}
                  >
                    <Stamp category={item.category} size={49} />
                    <span><strong>{item.name}</strong><small>{item.category}의 마음</small></span>
                    <b aria-hidden="true">{familyPick === item.id ? "✓" : "＋"}</b>
                  </button>
                ))}
              </div>
            ) : (
              <div className="empty-note">
                <span aria-hidden="true">🏡</span>
                <strong>초대할 친구가 없어요</strong>
                <small>곰을 키워 새로운 친구를 만나 보세요.</small>
              </div>
            )}
            {unplaced.length > 0 && (
              <Button disabled={!familyPick} onClick={() => go(30)}>선택한 친구 초대하기</Button>
            )}
            <Button secondary onClick={() => go(28)}>집으로 돌아가기</Button>
          </>
        );
      }
      case 30: {
        const chosen = state.characters.find((item) => item.id === familyPick);
        return (
          <>
            <div className="welcome-resident">
              <Art kind="human" height={226} />
              <h2>{chosen ? chosen.name + " · 우리 집에 초대할까요?" : "초대할 친구를 선택해 주세요"}</h2>
              <p>같은 집에서 새로운 이야기를 만들어 가요.</p>
            </div>
            <Button
              disabled={!chosen}
              onClick={() => {
                if (chosen && !state.family.includes(chosen.id)) {
                  patch({ family: [...state.family, chosen.id] });
                }
                setFamilyPick("");
                go(28);
              }}
            >
              우리 집으로 초대하기
            </Button>
            <Button secondary onClick={() => go(29)}>다시 고르기</Button>
          </>
        );
      }
      case 31: {
        const residentCount = state.characters.filter((item) => state.family.includes(item.id)).length;
        return (
          <div className="egg-experience">
            <Art kind="egg" height={228} />
            <h2>{residentCount >= 2 ? "특별한 인연이 모였어요!" : "특별한 알을 기다리는 중"}</h2>
            <p>{residentCount >= 2
              ? "함께 사는 인간 두 명이 모였어요. 특별한 알의 획득 및 부화는 현재 기획 시연 단계예요."
              : "인간이 된 친구를 두 명 이상 같은 집에 모으면 특별한 알을 만날 수 있어요."}</p>
            <p className="muted-note center-note">현재 개발용 미리보기이며 특별 알 지급은 아직 구현되지 않았어요.</p>
            <Button onClick={() => go(28)}>우리 집으로 돌아가기</Button>
          </div>
        );
      }
      case 32:
        return (
          <div className="decor-preview">
            <span className="decor-icon" aria-hidden="true">🪴</span>
            <h2>우리 집을 꾸미는 날도 올 거예요</h2>
            <p>가구와 집 꾸미기 기능은 추후 업데이트를 준비 중이에요.</p>
            <Button onClick={() => go(28)}>가족의 집으로</Button>
          </div>
        );
      case 33:
        return (
          <>
            <div className="setting-links">
              <button onClick={() => { setNickname(state.nickname); setEditingProfile(true); go(4); }}><span>☺</span><strong>내 프로필</strong><small>별명 변경</small><b>›</b></button>
              <button onClick={() => go(35)}><span>▤</span><strong>일기와 개인정보</strong><small>기록 및 동의</small><b>›</b></button>
              <button onClick={() => { setMemorySettingsReturn(33); go(24); }}><span>✦</span><strong>기억 회상 설정</strong><small>회상에 사용할 일기</small><b>›</b></button>
              <button onClick={() => go(34)}><span>◷</span><strong>알림 설정</strong><small>기록 알림</small><b>›</b></button>
            </div>
            <Button secondary onClick={() => { setAuthPreview(false); go(39); }}>로그아웃 화면</Button>
          </>
        );
      case 34:
        return (
          <>
            <div className="settings-explain">
              <strong>나에게 편한 기록 시간</strong>
              <p>부담 없는 시간에 일기를 떠올릴 수 있도록 시간을 설정해요.</p>
            </div>
            <div className="time-setting">
              <label htmlFor="reminder-time">하루 기록 알림</label>
              <div className="time-control">
                <input
                  id="reminder-time"
                  type="time"
                  className="field"
                  value={state.reminderTime}
                  onChange={(event) => {
                    if (validReminderTime(event.target.value)) {
                      patch({ reminderTime: event.target.value, notifications: true });
                    }
                  }}
                />
                <button type="button"
                  className={"reminder-toggle " + (state.notifications ? "enabled" : "")}
                  aria-pressed={state.notifications}
                  onClick={() => patch({ notifications: !state.notifications })}
                >
                  {state.notifications ? "사용 중" : "알림 꺼짐"}
                </button>
              </div>
              <p className="muted-note">
                {state.notifications
                  ? "매일 " + state.reminderTime + "에 기록하도록 설정했어요."
                  : "시간을 고르거나 사용 버튼을 누르면 알림을 켤 수 있어요."}
              </p>
            </div>
            <p className="muted-note">현재는 시간 설정을 저장하는 데모예요. 실제 기기 알림은 앱 권한과 알림 기능 연결 후 작동해요.</p>
            <Button onClick={() => go(33)}>설정 마치기</Button>
          </>
        );
      case 35:
        return (
          <>
            <Check
              label="기억 회상 허용"
              description="동의를 끄면 저장된 회상도 지워져요."
              checked={state.memoryAllowed}
              onChange={(value) => patch({ memoryAllowed: value })}
            />
            <Check
              label="AI 경험 추천"
              description="일기 카테고리를 AI가 추천해요."
              checked={state.aiAllowed}
              onChange={(value) => patch({ aiAllowed: value })}
            />
            <Button onClick={() => go(33)}>설정 저장</Button>
          </>
        );
      case 36:
        return (
          <>
            <div className="category-guide">
              <strong>AI가 잠깐 쉬고 있어요.</strong>
              <p>오늘의 경험은 직접 골라도 괜찮아요!</p>
            </div>
            {categoryChoices()}
            <Button disabled={!category} onClick={saveDiary}>이 경험으로 일기 저장</Button>
          </>
        );
      case 37:
        return (
          <>
            <div className="reward-celebrate">
              <span className="eyebrow">오늘의 기록 완료 ✨</span>
              <h2>오늘도 한 페이지를 채웠어요!</h2>
              <GrowthScene growth={state.growth} height={190} />
              <p>오늘의 먹이는 이미 받았지만, 일기는 얼마든지 쓸 수 있어요.</p>
            </div>
            <Button onClick={() => go(7)}>일기장으로 돌아가기</Button>
          </>
        );
      case 38:
        return (
          <>
            <div className="empty-note">
              <span aria-hidden="true">📖</span>
              <strong>아직 작성한 일기가 없어요.</strong>
              <small>첫 번째 하루를 기록하면 달력에 도장이 남아요.</small>
            </div>
            <Button onClick={newDiary}>첫 일기 쓰기</Button>
          </>
        );
      case 39:
      case 40:
        return (
          <AuthForm
            key={page}
            signup={page === 40}
            demo
            email={email}
            password={password}
            onEmailChange={setEmail}
            onPasswordChange={setPassword}
            onSubmit={(event) => {
              event.preventDefault();
              setPassword("");
              setAuthPreview(true);
              go(page === 40 ? 2 : 6);
            }}
            onSignup={() => {
              setEmail("");
              setPassword("");
              go(40);
            }}
          />
        );
      default:
        return button("홈으로", 6);
    }
  }
  const nav = [
    { icon: "⌂", label: "우리 곰", id: 6 },
    { icon: "▤", label: "일기장", id: 7 },
    { icon: "▣", label: "도감", id: 27 },
    { icon: "♧", label: "가족", id: 28 },
  ];
  const navActive =
    (page >= 7 && page <= 15) || (page >= 36 && page <= 38)
      ? 7
      : page >= 21 && page <= 27
        ? 27
        : page >= 28 && page <= 32
          ? 28
          : 6;
  const authPage = page === 1 || page === 39 || page === 40;
  return (
    <div className="workspace">
      <main className={`phone${authPage ? " auth-phone" : ""}${page === 1 ? " welcome-phone" : ""}`} aria-label="하루곰">
        <div className="status">
          <span>
            {new Date().toLocaleTimeString("ko-KR", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
            })}
          </span>
          <span>●●● 100%</span>
        </div>
        {!authPage && <header className="sign">
          {page !== 1 && (
            <button
              className="back"
              aria-label="뒤로 가기"
              onClick={() => (history.length > 1 ? history.back() : go(1))}
            >
              ‹
            </button>
          )}
          <span>🌱</span>
          <span>사람 만드는 중</span>
          <button className="settings" aria-label="설정" onClick={() => go(33)}>
            ♧
          </button>
        </header>}
        <section className={authPage ? "content auth-content" : "content"} tabIndex={-1} ref={contentRef}>
          {!authPage && page !== 6 && <Heading title={title} subtitle={subtitle} />}
          {renderPage()}
          {error && (
            <div role="alert" className="notice">
              {error}
            </div>
          )}
        </section>
        {!authPage && <nav className="navigation" aria-label="하단 메뉴">
          {nav.map((item) => (
            <button
              key={item.id}
              className={navActive === item.id ? "active" : ""}
              onClick={() => go(item.id)}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>}
      </main>
      {showDemoTools && (
        <aside className="preview">
          <h2>하루곰 · 시연 도구</h2>
          <p>
            시연을 위한 기능이에요. 이 브라우저에 저장된 데모 기록만 변경돼요.
            개인정보가 아닌 가상 기록으로 테스트해 주세요.
          </p>
          <label htmlFor="screen-select">화면 바로가기</label>
          <select
            id="screen-select"
            value={page}
            onChange={(event) => go(Number(event.target.value))}
          >
            {[...screens, ...authScreens].map((item) => (
              <option key={item.id} value={item.id}>
                {String(item.id).padStart(2, "0")} · {item.title}
              </option>
            ))}
          </select>
          <details>
            <summary>시연 데이터</summary>
            <p>
              서로 다른 5가지 가상 일기와 먹이를 채워 달력·진화·AI 기억 회상을 한 번에 살펴볼 수 있어요.
            </p>
            <Button
              secondary
              onClick={() => {
                // 실제 사용자 데이터가 아닌 가상 일기 5개로 회상·달력 흐름을 시연합니다.
                const demoNotes: Array<{ offset: number; category: Category; content: string }> = [
                  { offset: 0, category: "용기", content: "오늘 처음으로 팀 프로젝트 발표에 도전했다. 많이 긴장했지만 친구들과 함께 끝까지 해냈다. 발표를 마친 뒤에는 생각보다 잘 해냈다는 마음이 들었다." },
                  { offset: 3, category: "햇살", content: "오후에 따뜻한 햇살을 받으며 공원을 산책했다. 오랜만에 마음이 가벼웠고, 집에 돌아오는 길에는 좋아하는 빵도 샀다. 사소하지만 즐거운 하루였다." },
                  { offset: 6, category: "지혜", content: "개발하다 막혔던 오류를 오늘은 스스로 해결했다. 오류 메시지를 차근차근 읽고 코드를 비교하니 원인을 알 수 있었다. 급할수록 천천히 확인하는 게 중요하다는 걸 배웠다." },
                  { offset: 10, category: "사랑", content: "오랜만에 친구와 저녁을 먹었다. 서로의 고민을 들어 주며 많이 웃었고, 힘든 때에도 곁에 있어 주는 사람이 있다는 게 고마웠다." },
                  { offset: 13, category: "달빛", content: "오늘은 계획했던 일을 다 끝내지 못해서 조금 속상했다. 그래도 무리해서 스스로를 몰아붙이기보다는 잠깐 쉬어 가기로 했다. 내일은 다시 작은 일부터 시작해야겠다." },
                ];
                const demoDiaries: Diary[] = demoNotes.map((note) => {
                  const date = new Date();
                  date.setDate(date.getDate() - note.offset);
                  const day = [
                    date.getFullYear(),
                    String(date.getMonth() + 1).padStart(2, "0"),
                    String(date.getDate()).padStart(2, "0"),
                  ].join("-");
                  return {
                    id: crypto.randomUUID(),
                    date: day,
                    content: note.content,
                    category: note.category,
                    memoryAllowed: true,
                  };
                });
                setState((previous) => ({
                  ...previous,
                  bearName: previous.bearName.trim() || DEFAULT_BEAR_NAME,
                  growth: 20,
                  characters: [],
                  family: [],
                  diaries: demoDiaries,
                  memoryAllowed: true,
                  aiAllowed: true,
                  memoryCache: {},
                  food: [
                    { id: crypto.randomUUID(), kind: "마늘", category: "용기" },
                  ],
                  rewardedDates: demoDiaries.map((item) => item.date),
                  currentDiaryIds: demoDiaries.map((item) => item.id),
                  feedingHistory: Array.from({ length: 20 }, (_, i) =>
                    demoNotes[i % demoNotes.length].category),
                  personalityCounts: {
                    햇살: 4, 달빛: 4, 지혜: 4, 용기: 4, 사랑: 4,
                  },
                }));
                setMemoryIndex(0);
                setSelectedCharacterId(undefined);
                setMemoryError("");
                setMemoryRetry(0);
                setLastFood(undefined);
                setSelectedFood(undefined);
                setSelectedId(undefined);
                go(6);
              }}
            >
              가상 일기 5개 + 진화 직전
            </Button>
            <Button secondary onClick={() => {
              if (window.confirm("이 브라우저의 하루곰 데모 일기, 성장 기록, 기억을 모두 초기화할까요? 되돌릴 수 없어요.")) {
                reset();
              }
            }}>
              데모 데이터 초기화
            </Button>
          </details>
          <small>
            {authPreview ? "인증 화면 체험 완료 · " : ""}공개 데모 · 데이터는 이 브라우저에 저장
          </small>
        </aside>
      )}
    </div>
  );
}
export default App;
