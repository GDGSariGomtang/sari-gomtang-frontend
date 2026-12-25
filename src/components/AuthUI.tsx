import type { FormEvent } from "react";
import { Button, Heading } from "./UI";

function BearFootprint() {
  return (
    <img
      className="auth-paw"
      src={import.meta.env.BASE_URL + "assets/bear-footprint.svg"}
      width={130}
      height={128}
      alt=""
    />
  );
}

export function WelcomeScreen({
  onStart,
  onLogin,
  busy = false,
}: {
  onStart: () => void;
  onLogin: () => void;
  busy?: boolean;
}) {
  return (
    <div className="auth-layout welcome-layout">
      <Heading title="처음 만나는 하루곰" subtitle="일기로 곰을 사람으로" />
      <BearFootprint />
      <div className="auth-actions">
        <Button onClick={onStart} disabled={busy}>시작하기</Button>
        <Button secondary onClick={onLogin} disabled={busy}>이미 계정이 있어요</Button>
      </div>
    </div>
  );
}

export function AuthForm({
  signup,
  demo = false,
  email,
  password,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  onSignup,
  busy = false,
}: {
  signup: boolean;
  demo?: boolean;
  email: string;
  password: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onSignup: () => void;
  busy?: boolean;
}) {
  return (
    <div className="auth-layout">
      <Heading title={signup ? "회원가입" : "로그인"} />
      <BearFootprint />
      <form className="auth-form" onSubmit={onSubmit}>
        <div className="info-card auth-fields">
          <label className="field-label" htmlFor="email">이메일</label>
          <input
            id="email"
            className="field"
            type="email"
            placeholder={demo ? "demo@example.com" : "이메일"}
            value={email}
            onChange={(event) => onEmailChange(event.target.value)}
            disabled={busy}
            maxLength={demo ? undefined : 254}
            autoComplete={demo ? "off" : "email"}
            required
          />
          <label className="field-label" htmlFor="password">비밀번호</label>
          <input
            id="password"
            className="field"
            type="password"
            placeholder={demo ? "테스트용 비밀번호" : signup ? "이메일과 다른 15~128자 비밀번호" : "비밀번호"}
            value={password}
            onChange={(event) => onPasswordChange(event.target.value)}
            disabled={busy}
            minLength={demo ? 4 : undefined}
            maxLength={demo ? undefined : 256}
            autoComplete={demo ? "off" : signup ? "new-password" : "current-password"}
            required
          />
        </div>
        <div className="auth-actions">
          <button className="cta" type="submit" disabled={busy}>
            {signup ? "회원가입 완료" : "시작하기"}
          </button>
          {!signup && (
            <button className="cta secondary" type="button" disabled={busy} onClick={onSignup}>
              회원가입하기
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
