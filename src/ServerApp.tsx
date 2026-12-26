import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Art, Button, Card, FoodIcon, Growth, Heading, Stamp } from "./components/UI";
import { AuthForm, WelcomeScreen } from "./components/AuthUI";
import { GrowthScene } from "./components/GrowthScene";
import { ApiError } from "./services/api";
import { categoryLabels, foodLabel, hasSession, seoulToday, server, stageLabels } from "./services/server";
import type { Bear, Profile, Reward, ServerCategory, ServerDiary } from "./services/server";

type Page = "intro" | "login" | "signup" | "home" | "diaries" | "write" | "category" |
  "reward" | "detail" | "edit" | "delete" | "food" | "growth" | "evolution" | "collection" | "settings" | "reminders" | "memory-settings" | "bear-name";
const categories = Object.keys(categoryLabels) as ServerCategory[];
const pageTitles: Record<Page, string> = {
  intro: "처음 만나는 하루곰", login: "로그인", signup: "회원가입", home: "우리 곰",
  diaries: "일기 보관함", write: "일기 쓰기", category: "오늘의 경험 선택", reward: "오늘의 기록을 남겼어요",
  detail: "일기 상세", edit: "일기 수정", delete: "일기 삭제", food: "먹이 가방", growth: "성장 단계",
  evolution: "인간으로 성장했어요!", collection: "캐릭터 도감", settings: "설정",
  reminders: "알림 설정", "memory-settings": "기억 회상 설정", "bear-name": "새로운 곰 이름 짓기",
};
function upsert<T extends { id: string }>(items: T[], item: T) {
  return [...items.filter((old) => old.id !== item.id), item];
}
function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof TypeError || (error instanceof DOMException && error.name === "TimeoutError")) {
    return "서버에 연결하지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.";
  }
  return error instanceof Error ? error.message : "오류가 발생했어요. 다시 시도해 주세요.";
}

export default function ServerApp() {
  const [page, setPage] = useState<Page>(hasSession() ? "home" : "intro");
  const [profile, setProfile] = useState<Profile>();
  const [characters, setCharacters] = useState<Bear[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [diaries, setDiaries] = useState<ServerDiary[]>([]);
  const [date, setDate] = useState(seoulToday);
  const [cursor, setCursor] = useState<string | null>(null);
  const [selectedDiary, setSelectedDiary] = useState<ServerDiary>();
  const [selectedFood, setSelectedFood] = useState("");
  const [feedConfirmOpen, setFeedConfirmOpen] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(() => localStorage.getItem("harugom-reminder-enabled") === "true");
  const [reminderTime, setReminderTime] = useState(() => {
    const time = localStorage.getItem("harugom-reminder-time") || "21:00";
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : "21:00";
  });
  const [lastReward, setLastReward] = useState<Reward | null>(null);
  const [evolved, setEvolved] = useState<Bear>();
  const [newbornBearId, setNewbornBearId] = useState("");
  const [newbornName, setNewbornName] = useState("");
  const [localBearNames, setLocalBearNames] = useState<Record<string, string>>(() => {
    try { return JSON.parse(localStorage.getItem("harugom-server-bear-names") || "{}") as Record<string,string>; }
    catch { return {}; }
  });
  const [draft, setDraft] = useState("");
  const [category, setCategory] = useState<ServerCategory>("COURAGE");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const lock = useRef(false);
  const started = useRef(false);
  const diaryKeys = useRef(new Map<string, string>());
  const feedingKeys = useRef(new Map<string, string>());

  const bear = characters.find((item) => item.stage !== "HUMAN" && item.stage !== "EGG");
  const food = rewards.find((item) => item.id === selectedFood) ?? rewards[0];
  useEffect(() => { localStorage.setItem("harugom-server-bear-names", JSON.stringify(localBearNames)); }, [localBearNames]);
  useEffect(() => {
    localStorage.setItem("harugom-reminder-enabled", String(reminderEnabled));
    localStorage.setItem("harugom-reminder-time", reminderTime);
  }, [reminderEnabled, reminderTime]);

  function go(next: Page) {
    setPage(next);
    setError("");
    setMessage("");
    window.scrollTo(0, 0);
  }
  function clearAccount() {
    setProfile(undefined);
    setCharacters([]);
    setRewards([]);
    setDiaries([]);
    setCursor(null);
    setSelectedDiary(undefined);
    setSelectedFood("");
    setLastReward(null);
    setEvolved(undefined);
    setNewbornBearId("");
    setNewbornName("");
    setDraft("");
    setPassword("");
    diaryKeys.current.clear();
    feedingKeys.current.clear();
  }

  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    const hadSession = hasSession();
    try { await action(); }
    catch (cause) {
      if (hadSession && !hasSession()) {
        clearAccount();
        setPage("login");
      }
      setError(errorMessage(cause));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function refreshHome() {
    const [account, cast, inventory] = await Promise.all([
      server.me(), server.characters(), server.rewards(),
    ]);
    setProfile(account);
    setCharacters(cast.items);
    setRewards(inventory.items);
  }
  useEffect(() => {
    if (!started.current && hasSession()) {
      started.current = true;
      void run(refreshHome);
    }
  }, []);

  function navigate(next: Page) {
    if (lock.current) return;
    if (next === "home" || next === "food" || next === "collection") {
      go(next);
      void run(refreshHome);
    } else if (next === "diaries") {
      go(next);
      void run(() => loadDay(date));
    } else {
      go(next);
    }
  }
  async function loadDay(value: string, more?: string) {
    const result = await server.diaries(value, more);
    // On a date change the displayed date and rows move together on success.
    setDate(value);
    setDiaries((old) => more ? [...old, ...result.items] : result.items);
    setCursor(result.nextCursor);
  }
  function beginDiary() {
    diaryKeys.current.clear();
    setDraft("");
    setCategory("COURAGE");
    go("write");
  }
  function openDiary(item: ServerDiary) {
    void run(async () => {
      const latest = await server.diary(item.id);
      setSelectedDiary(latest);
      go("detail");
    });
  }
  function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const credentials = { email: email.trim(), password };
    if (page === "signup" && ([...password].length < 15 || [...password].length > 128)) {
      setError("비밀번호는 15~128자로 입력해 주세요.");
      return;
    }
    void run(async () => {
      try {
        if (page === "signup") {
          await server.signup(credentials);
          go("login");
          setMessage("가입했어요! 같은 계정으로 로그인해 주세요.");
          return;
        }
        await server.login(credentials);
        clearAccount();
        go("home");
        await refreshHome();
      } finally { setPassword(""); }
    });
  }
  function saveDiary() {
    if (!draft.trim()) return;
    const input = { content: draft.trim(), category };
    const signature = JSON.stringify(input);
    const key = diaryKeys.current.get(signature) ?? crypto.randomUUID();
    diaryKeys.current.set(signature, key);
    void run(async () => {
      const result = await server.createDiary(input, key);
      diaryKeys.current.clear();
      setSelectedDiary(result);
      setLastReward(result.reward);
      setDate(result.diaryDate);
      setDiaries((items) => upsert(items.filter((item) => item.diaryDate === result.diaryDate), result));
      setCursor(null);
      if (result.reward) setRewards((items) => upsert(items, result.reward!));
      setDraft("");
      go("reward");
    });
  }
  function editDiary() {
    if (!selectedDiary || !draft.trim()) return;
    void run(async () => {
      const result = await server.updateDiary(selectedDiary.id, { content: draft.trim(), category });
      setSelectedDiary(result);
      setDiaries((items) => upsert(items, result));
      go("detail");
      setMessage("일기가 수정됐어요.");
    });
  }
  function deleteDiary() {
    if (!selectedDiary) return;
    void run(async () => {
      await server.deleteDiary(selectedDiary.id);
      setDiaries((items) => items.filter((item) => item.id !== selectedDiary.id));
      setSelectedDiary(undefined);
      setLastReward(null);
      go("diaries");
      setMessage("일기가 삭제됐어요. 이미 받은 먹이는 유지돼요.");
    });
  }
  function feed() {
    if (!bear || !food) return;
    setFeedConfirmOpen(false);
    const signature = bear.id + ":" + food.id;
    const key = feedingKeys.current.get(signature) ?? crypto.randomUUID();
    feedingKeys.current.set(signature, key);
    void run(async () => {
      const result = await server.feed(bear.id, food.id, key);
      feedingKeys.current.delete(signature);
      setRewards((items) => items.filter((item) => item.id !== result.rewardId));
      setSelectedFood("");
      setFeedConfirmOpen(false);
      setCharacters((items) => {
        const updated = upsert(items, result.character);
        return result.newBear ? upsert(updated, result.newBear) : updated;
      });
      if (result.character.stage === "HUMAN") {
        setEvolved(result.character);
        setNewbornBearId(result.newBear?.id ?? "");
        setNewbornName("");
        go("evolution");
      } else {
        go("growth");
        setMessage("먹이를 먹고 한 단계 더 자랐어요!");
      }
    });
  }
  function action(label: ReactNode, next: Page, secondary = false) {
    return <Button disabled={busy} secondary={secondary} onClick={() => navigate(next)}>{label}</Button>;
  }
  function choiceList() {
    return <div className="stamp-list" role="group" aria-label="경험 카테고리">
      {categories.map((item) => <button key={item} disabled={busy}
        className={"stamp-choice " + (item === category ? "selected" : "")}
        aria-pressed={item === category} onClick={() => setCategory(item)}>
        <Stamp category={categoryLabels[item]} size={50} />{categoryLabels[item]}
      </button>)}
    </div>;
  }
  function draftInput() {
    return <section className="info-card">
      <label className="field-label" htmlFor="diary-draft">오늘은 어떤 하루였나요?</label>
      <textarea className="field" id="diary-draft" maxLength={5000} value={draft}
        disabled={busy} placeholder="오늘 있었던 일을 적어 보세요." onChange={(e) => setDraft(e.target.value)} />
      <span className="card-copy">{draft.length} / 5000</span>
    </section>;
  }
  function renderPage(): ReactNode {
    switch (page) {
      case "intro":
        return <WelcomeScreen busy={busy} onStart={() => navigate("login")} onLogin={() => navigate("login")} />;
      case "login":
      case "signup":
        return (
          <AuthForm
            key={page}
            signup={page === "signup"}
            email={email}
            password={password}
            onEmailChange={setEmail}
            onPasswordChange={setPassword}
            onSubmit={submitAuth}
            onSignup={() => {
              setEmail("");
              setPassword("");
              navigate("signup");
            }}
            busy={busy}
          />
        );
      case "home":
        return <>
          <div className="hero-label">
            <div className="home-greeting">
              <span className="eyebrow">오늘도 반가워요 🌿</span>
              <strong>우리 곰의 작은 하루</strong>
            </div>
            <button className="balance" aria-label="먹이 가방" disabled={busy}
              onClick={() => navigate("food")}>
              <Stamp category="햇살" size={38} />{rewards.length}
            </button>
          </div>
          <div className="hero-art">
            <GrowthScene growth={bear?.feedingCount ?? 0} height={260} />
            <span className="hero-art-note">일기 한 줄이 성장의 한 걸음이 돼요 ✦</span>
          </div>
          <div className="bear-summary">
            <div><strong>{bear ? (localBearNames[bear.id] || "우리 곰") : "우리 곰"}</strong><small>함께 채우는 21개의 하루</small></div>
            <span className="stage-pill">{bear ? stageLabels[bear.stage] : "기다리는 중"}</span>
          </div>
          {bear && <Growth value={bear.feedingCount} onClick={() => navigate("growth")} />}
          <div className="row">
            <Button disabled={busy || !profile} onClick={beginDiary}>✎ 일기 쓰기</Button>
            {action("먹이 주기", "food", true)}
          </div>
          {!bear && !busy && <p className="muted-note">육성 중인 곰이 없으면 서버 데이터 상태를 확인해 주세요.</p>}
        </>;
      case "diaries":
        return <>
          <section className="info-card">
            <label className="field-label" htmlFor="record-date">기록 날짜</label>
            <input id="record-date" className="field" type="date" max={seoulToday()} value={date} disabled={busy}
              onChange={(e) => { const value = e.target.value; if (value) void run(() => loadDay(value)); }} />
          </section>
          {diaries.map((item) => <Card key={item.id} title={item.diaryDate + " · " + categoryLabels[item.category] + "의 하루"}
            onClick={() => { if (!busy) openDiary(item); }}>{item.content.slice(0, 100)}</Card>)}
          {!diaries.length && !busy && <Card title="아직 일기가 없어요">다른 날짜를 선택하거나 오늘의 기록을 남겨 보세요.</Card>}
          {cursor && <Button secondary disabled={busy} onClick={() => void run(() => loadDay(date, cursor))}>더 보기</Button>}
          <Button disabled={busy} onClick={beginDiary}>일기 쓰기</Button>
        </>;
      case "write":
        return <>
          <div className="date">{seoulToday()}</div>
          <div className="diary-editor">
            <label className="field-label" htmlFor="diary-draft">오늘은 어떤 하루였나요?</label>
            <textarea className="field" id="diary-draft" maxLength={5000}
              value={draft} disabled={busy}
              placeholder="오늘의 마음을 자유롭게 적어 보세요."
              onChange={(e) => setDraft(e.target.value)} />
            <p className="muted-note">{draft.length} / 5000자 · 첫 일기에만 먹이 1개</p>
          </div>
          <Button disabled={!draft.trim() || busy} onClick={() => go("category")}>경험 선택하기</Button>
          {action("취소", "diaries", true)}
        </>;
      case "category":
        return <>
          <div className="category-guide">
            <span className="eyebrow">오늘의 경험</span>
            <strong>{categoryLabels[category]} · {({
              SUNLIGHT: "기쁘고 행복했던 순간", MOONLIGHT: "속상하거나 마음이 무거웠던 순간",
              WISDOM: "새롭게 배우고 깨달았던 순간", COURAGE: "두려움을 넘어 도전했던 순간",
              LOVE: "누군가와 마음을 나눈 순간",
            } as Record<ServerCategory, string>)[category]}</strong>
            <p>오늘의 마음에 가장 가까운 도장을 골라 주세요.</p>
          </div>
          {choiceList()}
          <Button disabled={busy || !draft.trim()} onClick={saveDiary}>일기 저장하기</Button>
          {action("일기 다시 쓰기", "write", true)}
        </>;
      case "reward":
        return lastReward ? <>
          <div className="reward-celebrate">
            <span className="eyebrow">오늘의 기록 완료 ✨</span>
            <h2>작은 선물이 도착했어요!</h2>
            <div className="reward-food">
              <FoodIcon kind={foodLabel(lastReward)} category={categoryLabels[lastReward.category]} size={96} />
            </div>
            <strong>{categoryLabels[lastReward.category]} {foodLabel(lastReward)} ×1</strong>
            <p>오늘의 마음이 곰에게 전해질 거예요.</p>
          </div>
          {action("먹이 주러 가기", "food")}{action("일기장으로", "diaries", true)}
        </> : <>
          <div className="reward-celebrate">
            <span className="eyebrow">오늘의 기록 완료 ✨</span>
            <h2>오늘도 한 페이지를 채웠어요!</h2>
            <GrowthScene growth={bear?.feedingCount ?? 0} height={189} />
            <p>오늘의 먹이는 이미 받았지만, 일기는 얼마든지 쓸 수 있어요.</p>
          </div>
          {action("일기장으로 돌아가기", "diaries")}
        </>;
      case "detail":
        return selectedDiary ? <>
          <div className="date">{selectedDiary.diaryDate}</div>
          <section className="info-card"><div className="diary-body">{selectedDiary.content}</div></section>
          <Card title={"오늘의 경험 · " + categoryLabels[selectedDiary.category]}><Stamp category={categoryLabels[selectedDiary.category]} /></Card>
          <Button disabled={busy} onClick={() => { setDraft(selectedDiary.content); setCategory(selectedDiary.category); go("edit"); }}>일기 수정</Button>
          {action("삭제하기", "delete", true)}{action("일기 보관함", "diaries", true)}
        </> : action("일기 보관함", "diaries");
      case "edit":
        return <>{draftInput()}{choiceList()}<Button disabled={busy || !draft.trim()} onClick={editDiary}>수정 완료</Button>{action("취소", "detail", true)}</>;
      case "delete":
        return <><Card title="이 일기를 삭제할까요?">이미 지급된 먹이는 회수되지 않아요.</Card>
          <Button disabled={busy} onClick={deleteDiary}>삭제하기</Button>{action("취소", "detail", true)}</>;
      case "food": {
        const groups = categories.flatMap((category) =>
          (["GARLIC", "MUGWORT"] as const).map((kind) => ({
            category, kind,
            items: rewards.filter((item) => item.category === category && item.foodType === kind),
          })),
        ).filter((group) => group.items.length > 0);
        return <>
          <div className="food-intro">
            <GrowthScene growth={bear?.feedingCount ?? 0} height={205} />
            <div><strong>오늘도 한 입, 한 뼘 🌱</strong><span>소중한 경험을 전해 주세요.</span></div>
          </div>
          <div className="inventory-title"><strong>내 먹이</strong><span>총 {rewards.length}개</span></div>
          {groups.length > 0 ? <div className="food-inventory">
            {groups.map((group) => {
              const picked = group.items[0];
              return <button key={group.category + group.kind} disabled={busy || !bear}
                className={"food-item " + (food?.id === picked.id ? "selected" : "")}
                onClick={() => { setSelectedFood(picked.id); setFeedConfirmOpen(true); }}>
                <FoodIcon kind={foodLabel(picked)} category={categoryLabels[group.category]} size={48} />
                <strong>{categoryLabels[group.category]} {foodLabel(picked)}</strong>
                <span>×{group.items.length}</span>
              </button>;
            })}
          </div> : <div className="empty-note"><span>🌿</span><strong>아직 먹이가 없어요</strong>
            <small>일기를 적으면 작은 선물이 찾아와요.</small></div>}
          {bear && <Growth value={bear.feedingCount} />}
          {!rewards.length && <Button disabled={busy} onClick={beginDiary}>✎ 일기 쓰기</Button>}
          {feedConfirmOpen && food && bear && <div className="feed-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !busy) setFeedConfirmOpen(false);
            }}>
            <div className="feed-sheet" role="dialog" aria-modal="true" aria-labelledby="server-feed-title">
              <button className="sheet-close" disabled={busy} aria-label="닫기"
                onClick={() => setFeedConfirmOpen(false)}>×</button>
              <div className="sheet-art"><FoodIcon kind={foodLabel(food)}
                category={categoryLabels[food.category]} size={82}/></div>
              <h2 id="server-feed-title">{categoryLabels[food.category]} {foodLabel(food)} 먹이기</h2>
              <p>한 입 먹으면 조금 더 성장해요.</p>
              <Button disabled={busy} onClick={feed}>{busy ? "먹는 중…" : "먹이 주기"}</Button>
              <Button secondary disabled={busy} onClick={() => setFeedConfirmOpen(false)}>나중에 줄래요</Button>
            </div>
          </div>}
        </>;
      }
      case "growth":
        return bear ? <>
          <GrowthScene growth={bear.feedingCount} height={228} />
          <div className="growth-explainer">
            <strong>한 입씩, 사람에 가까워져요</strong>
            <p>하루의 경험을 담은 먹이를 줄 때마다 곰이 조금씩 성장해요.</p>
          </div>
          <Growth value={bear.feedingCount} />
          <div className="stage-list">{([0, 4, 9, 15, 21]).map((count, idx) =>
            <div key={count} className={"stage " + (bear.feedingCount >= count ? "reached" : "")}>
              <strong>{count}개</strong>{["아기곰", "조금 큰 곰", "어른곰", "반곰반인간", "인간"][idx]}
            </div>)}</div>
          <div className="settings-explain"><strong>지금까지 모은 경험</strong>
            <p>{categories.filter((item) => (bear.personalityCounts[item] ?? 0) > 0)
              .map((item) => categoryLabels[item] + " " + bear.personalityCounts[item] + "번").join(" · ") || "첫 경험을 기다려요."}</p>
          </div>
          {action("우리 곰으로", "home")}
        </> : action("우리 곰으로", "home");
      case "evolution":
        return <>
          <Art kind="human" /><Card title="21개의 경험을 모았어요!">곰이 인간으로 성장했어요.</Card>
          {evolved && <Growth value={evolved.feedingCount} />}
          <Card green title="새로운 아기곰이 찾아왔어요">다음 곰과 함께 또 하루를 기록해요.</Card>
          {newbornBearId
            ? action("새 아기곰 이름 짓기", "bear-name")
            : action("우리 곰 만나기", "home")}
          {action("캐릭터 도감", "collection", true)}
        </>;
      case "collection": {
        const humans = characters.filter((item) => item.stage === "HUMAN");
        return <>
          <Art kind="human" height={220} />
          {humans.length ? humans.map((item, index) => <Card key={item.id} title={"성장한 인간 " + (index + 1)}>
            {categories.map((category) => <div key={category}>{categoryLabels[category]} · {item.personalityCounts[category] ?? 0}</div>)}</Card>)
            : <Card title="아직 인간이 된 친구가 없어요">곰과 함께 하루를 기록해 보세요.</Card>}
          {action("우리 곰", "home")}
        </>;
      }
      case "bear-name":
        return <>
          <div className="egg-experience">
            <GrowthScene growth={0} height={220} />
            <h2>새로운 곰이 태어났어요!</h2>
            <p>우리 곰에게 이름을 선물해 주세요.</p>
          </div>
          <div className="name-form">
            <label className="field-label" htmlFor="server-bear-name">새 곰의 이름</label>
            <input id="server-bear-name" className="field"
              value={newbornName} maxLength={20} placeholder="예: 보리"
              onChange={(event) => setNewbornName(event.target.value)} />
            <p className="muted-note">현재 이름은 이 브라우저에만 저장돼요. 서버의 캐릭터 이름 변경 API는 미연동이에요.</p>
          </div>
          <Button disabled={!newbornName.trim()} onClick={() => {
            setLocalBearNames((previous) => ({ ...previous, [newbornBearId]: newbornName.trim() }));
            go("home");
            void run(refreshHome);
          }}>함께 시작하기</Button>
        </>;
      case "reminders":
        return <>
          <div className="settings-explain">
            <strong>나에게 편한 기록 시간</strong>
            <p>원하는 시간을 설정해 두고 하루를 돌아봐요.</p>
          </div>
          <div className="time-setting">
            <label htmlFor="server-reminder-time">하루 기록 알림</label>
            <div className="time-control">
              <input id="server-reminder-time" type="time" className="field"
                value={reminderTime}
                onChange={(event) => {
                  if (/^([01]\d|2[0-3]):[0-5]\d$/.test(event.target.value)) {
                    setReminderTime(event.target.value);
                    setReminderEnabled(true);
                  }
                }} />
              <button className={"reminder-toggle " + (reminderEnabled ? "enabled" : "")}
                aria-pressed={reminderEnabled} onClick={() => setReminderEnabled(!reminderEnabled)}>
                {reminderEnabled ? "사용 중" : "알림 꺼짐"}
              </button>
            </div>
            <p className="muted-note">{reminderEnabled
              ? "매일 " + reminderTime + "에 기록하도록 설정했어요."
              : "원하는 시간을 선택하고 알림을 켜 주세요."}</p>
          </div>
          <p className="muted-note">현재는 이 브라우저에 시간만 저장돼요. 실제 기기 알림 발송은 아직 연결되지 않았어요.</p>
          {action("설정 마치기", "settings")}
        </>;
      case "memory-settings":
        return <>
          <div className="settings-explain">
            <strong>내 기록으로 남기는 기억</strong>
            <p>인간 캐릭터는 내가 허용한 일기만 기억해야 해요.</p>
          </div>
          <div className="empty-note">
            <span aria-hidden="true">🔐</span>
            <strong>서버 연동을 준비하고 있어요</strong>
            <small>일기별 기억 선택과 회상 권한은 아직 서버 기능이 연결되지 않았어요. 데모에서 작동을 확인할 수 있어요.</small>
          </div>
          {action("설정으로 돌아가기", "settings")}
        </>;
      case "settings":
        return <>
          <div className="setting-links">
            <button onClick={() => go("reminders")}><span>◷</span><strong>알림 설정</strong><small>시간 직접 선택</small><b>›</b></button>
            <button onClick={() => go("memory-settings")}><span>✦</span><strong>기억 사용 설정</strong><small>회상 데이터 관리</small><b>›</b></button>
          </div>
          <Card title="내 계정">{profile?.email ?? "회원 정보를 불러오지 못했어요."}</Card>
          <Button disabled={busy} onClick={() => void run(async () => {
            await server.logout();
            clearAccount();
            go("login");
          })}>로그아웃</Button>{action("홈으로", "home", true)}
        </>;
    }
  }

  const loggedIn = hasSession();
  const authPage = page === "intro" || page === "login" || page === "signup";
  return <div className="workspace">
    <main className={`phone${authPage ? " auth-phone" : ""}${page === "intro" ? " welcome-phone" : ""}`} aria-label="하루곰">
      <div className="status"><span>{new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false })}</span><span>●●● 100%</span></div>
      {!authPage && <header className="sign">🌱 사람 만드는 중 {loggedIn && <button disabled={busy} className="settings" aria-label="설정" onClick={() => navigate("settings")}>♧</button>}</header>}
      <section className={authPage ? "content auth-content" : "content"}>
        {!authPage && page !== "home" && <Heading title={pageTitles[page]} />}
        {authPage && renderPage()}
        {busy && <div className="notice" role="status">불러오는 중…</div>}
        {error && <div className="notice" role="alert">{error}</div>}
        {message && <div className="notice" role="status">{message}</div>}
        {!authPage && renderPage()}
      </section>
      {loggedIn && !authPage && <nav className="navigation" aria-label="하단 메뉴">
        {([["⌂", "우리 곰", "home"], ["▤", "일기장", "diaries"], ["▣", "도감", "collection"], ["♧", "설정", "settings"]] as const).map(([icon, label, target]) =>
          <button key={target} disabled={busy} className={page === target ? "active" : ""} onClick={() => navigate(target)}><span>{icon}</span>{label}</button>)}
      </nav>}
    </main>
  </div>;
}
