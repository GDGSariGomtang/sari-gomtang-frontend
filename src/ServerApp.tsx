import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Art, Button, Card, FoodIcon, Growth, Heading, Stamp } from "./components/UI";
import { screens } from "./screens";
import { ApiError } from "./services/api";
import { categoryLabels, foodLabel, hasSession, seoulToday, server, stageLabels } from "./services/server";
import type { Bear, Profile, Reward, ServerCategory, ServerDiary } from "./services/server";

type Page = "intro" | "login" | "signup" | "home" | "diaries" | "write" | "category" |
  "reward" | "detail" | "edit" | "delete" | "food" | "growth" | "evolution" | "collection" | "settings";
const categories = Object.keys(categoryLabels) as ServerCategory[];
const pageTitles: Record<Page, string> = {
  intro: "처음 만나는 하루곰", login: "로그인", signup: "회원가입", home: "우리 곰",
  diaries: "일기 보관함", write: "일기 쓰기", category: "오늘의 경험 선택", reward: "오늘의 기록을 남겼어요",
  detail: "일기 상세", edit: "일기 수정", delete: "일기 삭제", food: "먹이 가방", growth: "성장 단계",
  evolution: "인간으로 성장했어요!", collection: "캐릭터 도감", settings: "설정",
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
  const [lastReward, setLastReward] = useState<Reward | null>(null);
  const [evolved, setEvolved] = useState<Bear>();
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
    const signature = bear.id + ":" + food.id;
    const key = feedingKeys.current.get(signature) ?? crypto.randomUUID();
    feedingKeys.current.set(signature, key);
    void run(async () => {
      const result = await server.feed(bear.id, food.id, key);
      feedingKeys.current.delete(signature);
      setRewards((items) => items.filter((item) => item.id !== result.rewardId));
      setSelectedFood("");
      setCharacters((items) => {
        const updated = upsert(items, result.character);
        return result.newBear ? upsert(updated, result.newBear) : updated;
      });
      if (result.character.stage === "HUMAN") {
        setEvolved(result.character);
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
        return <>
          <Art height={292} />
          {screens[0].cards.map(([title, copy]) => <Card key={title} title={title}>{copy}</Card>)}
          {action("시작하기", "signup")}{action("이미 계정이 있어요", "login", true)}
        </>;
      case "login":
      case "signup":
        return <>
          <Art height={205} />
          <form className="info-card" onSubmit={submitAuth}>
            <label htmlFor="email" className="field-label">이메일</label>
            <input id="email" className="field" type="email" maxLength={254} value={email} disabled={busy}
              autoComplete="email" onChange={(e) => setEmail(e.target.value)} required />
            <label htmlFor="password" className="field-label">비밀번호</label>
            <input id="password" className="field" type="password" value={password} disabled={busy}
              autoComplete={page === "signup" ? "new-password" : "current-password"}
              onChange={(e) => setPassword(e.target.value)} required maxLength={256} />
            {page === "signup" && <span className="card-copy">이메일과 다른 15~128자 비밀번호</span>}
            <button className="cta" type="submit" disabled={busy}>{page === "signup" ? "회원가입" : "로그인"}</button>
          </form>
          {action(page === "signup" ? "로그인" : "회원가입", page === "signup" ? "login" : "signup", true)}
        </>;
      case "home":
        return <>
          <div className="hero-label"><span>🌱 우리 곰의 하루</span>
            <button className="balance" aria-label="먹이 가방" disabled={busy} onClick={() => navigate("food")}>
              <Stamp category="햇살" size={44} />{rewards.length}
            </button>
          </div>
          <Art height={291} />
          {bear ? <>
            <Card title={stageLabels[bear.stage]}>내가 쓴 하루가 우리 곰의 기억이 돼요.</Card>
            <Growth value={bear.feedingCount} onClick={() => navigate("growth")} />
          </> : <Card title={busy ? "불러오는 중…" : "육성 중인 곰을 확인할 수 없어요."} />}
          <div className="row"><Button disabled={busy || !profile} onClick={beginDiary}>일기 쓰기</Button>
            {action("먹이 주기", "food", true)}</div>
          <Button secondary disabled={busy} onClick={() => void run(refreshHome)}>새로고침</Button>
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
          <div className="date">{seoulToday()}</div>{draftInput()}
          <Card title="보상 안내">하루 첫 일기만 마늘 또는 쑥 1개를 받아요.</Card>
          <Button disabled={!draft.trim() || busy} onClick={() => go("category")}>카테고리 선택</Button>
          {action("취소", "diaries", true)}
        </>;
      case "category":
        return <>
          <Card green title="나의 경험을 선택해요">{draft}</Card>{choiceList()}
          <Button disabled={busy || !draft.trim()} onClick={saveDiary}>{categoryLabels[category]}로 확정하기</Button>
          {action("일기 수정", "write", true)}
        </>;
      case "reward":
        return <>
          <Art kind={lastReward ? "food" : "bear"} height={220} />
          <Card green title={lastReward ? categoryLabels[lastReward.category] + " " + foodLabel(lastReward) + " · 1개" : "오늘의 보상은 이미 받았어요"}>
            {lastReward ? "첫 일기의 선물이 먹이 가방에 담겼어요." : "일기는 정상적으로 저장됐어요."}</Card>
          {action("먹이 가방", "food")}{action("일기 보관함", "diaries", true)}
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
      case "food":
        return <>
          <Art height={220} />
          <div className="food-row">{(["GARLIC", "MUGWORT"] as const).map((kind) => {
            const group = rewards.filter((item) => item.foodType === kind);
            const name = kind === "GARLIC" ? "마늘" : "쑥";
            return <button key={kind} disabled={busy || !group.length}
              className={"food-choice " + (food?.foodType === kind ? "selected" : "")}
              onClick={() => setSelectedFood(group[0].id)}><FoodIcon kind={name} />{name} ×{group.length}</button>;
          })}</div>
          {rewards.length > 0 && <section className="info-card">
            <label htmlFor="reward-id" className="field-label">먹이 선택</label>
            <select className="field" id="reward-id" value={food?.id ?? ""} disabled={busy} onChange={(e) => setSelectedFood(e.target.value)}>
              {rewards.map((item) => <option value={item.id} key={item.id}>{categoryLabels[item.category]} {foodLabel(item)}</option>)}
            </select>
          </section>}
          {bear && <Growth value={bear.feedingCount} />}
          <Button disabled={busy || !bear || !food} onClick={feed}>{food ? categoryLabels[food.category] + " " + foodLabel(food) + " 먹이기" : "먹이가 없어요"}</Button>
          {!food && <Button disabled={busy} secondary onClick={beginDiary}>일기 쓰기</Button>}
          {action("우리 곰으로", "home", true)}
        </>;
      case "growth":
        return bear ? <>
          <Art /><Growth value={bear.feedingCount} />
          <div className="stage-list">{([0, 4, 9, 15, 21]).map((count, idx) => <div key={count} className={"stage " + (bear.feedingCount >= count ? "reached" : "")}>
            <strong>{count}개</strong>{["아기곰", "조금 큰 곰", "어른곰", "반곰반인간", "인간"][idx]}</div>)}</div>
          <Card title="경험 성향">{categories.map((item) => <div key={item}>{categoryLabels[item]} · {bear.personalityCounts[item] ?? 0}</div>)}</Card>
          {action("우리 곰으로", "home")}
        </> : action("우리 곰으로", "home");
      case "evolution":
        return <>
          <Art kind="human" /><Card title="21개의 경험을 모았어요!">곰이 인간으로 성장했어요.</Card>
          {evolved && <Growth value={evolved.feedingCount} />}
          <Card green title="새로운 아기곰이 찾아왔어요">다음 곰과 함께 또 하루를 기록해요.</Card>
          {action("새 아기곰 만나기", "home")}{action("캐릭터 도감", "collection", true)}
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
      case "settings":
        return <>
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
  return <div className="workspace">
    <main className="phone" aria-label="하루곰">
      <div className="status"><span>{new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false })}</span><span>●●● 100%</span></div>
      <header className="sign">🌱 사람 만드는 중 {loggedIn && <button disabled={busy} className="settings" aria-label="설정" onClick={() => navigate("settings")}>♧</button>}</header>
      <section className="content">
        {page !== "home" && <Heading title={pageTitles[page]} />}
        {busy && <div className="notice" role="status">불러오는 중…</div>}
        {error && <div className="notice" role="alert">{error}</div>}
        {message && <div className="notice" role="status">{message}</div>}
        {renderPage()}
      </section>
      {loggedIn && <nav className="navigation" aria-label="하단 메뉴">
        {([["⌂", "우리 곰", "home"], ["▤", "일기장", "diaries"], ["▣", "도감", "collection"], ["♧", "설정", "settings"]] as const).map(([icon, label, target]) =>
          <button key={target} disabled={busy} className={page === target ? "active" : ""} onClick={() => navigate(target)}><span>{icon}</span>{label}</button>)}
      </nav>}
    </main>
  </div>;
}
