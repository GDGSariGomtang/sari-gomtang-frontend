import { useState } from "react";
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

type AuthErrors = { email?: string; password?: string };

export function validateAuthFields(
  email: string,
  password: string,
  invalidEmail: boolean,
  demo: boolean,
  signup: boolean,
): AuthErrors {
  const errors: AuthErrors = {};
  if (!email.trim()) errors.email = "이메일을 입력해 주세요.";
  else if (invalidEmail) errors.email = "올바른 이메일 형식으로 입력해 주세요.";
  if (!password) errors.password = "비밀번호를 입력해 주세요.";
  else if (demo && password.length < 4) errors.password = "테스트용 비밀번호는 4자 이상 입력해 주세요.";
  else if (!demo && signup && ([...password].length < 15 || [...password].length > 128)) {
    errors.password = "비밀번호는 15~128자로 입력해 주세요.";
  }
  return errors;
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
  const [errors, setErrors] = useState<AuthErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const emailInput = event.currentTarget.elements.namedItem("email") as HTMLInputElement;
    const passwordInput = event.currentTarget.elements.namedItem("password") as HTMLInputElement;
    const nextErrors = validateAuthFields(email, password, emailInput.validity.typeMismatch, demo, signup);
    setErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) {
      (nextErrors.email ? emailInput : passwordInput).focus();
      return;
    }
    onSubmit(event);
  }

  return (
    <div className="auth-layout">
      <Heading title={signup ? "회원가입" : "로그인"} />
      <BearFootprint />
      <form className="auth-form" autoComplete={demo ? "off" : undefined} noValidate onSubmit={handleSubmit}>
        <div className="info-card auth-fields">
          <label className="field-label" htmlFor="email">이메일</label>
          <input
            id="email"
            name="email"
            className="field"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            type="email"
            placeholder={demo ? "demo@example.com" : "이메일"}
            value={email}
            onChange={(event) => {
              onEmailChange(event.target.value);
              setErrors((previous) => ({ ...previous, email: undefined }));
            }}
            disabled={busy}
            maxLength={demo ? undefined : 254}
            autoComplete={demo ? "off" : "email"}
            required
          />
          {errors.email && <p className="auth-field-error" id="email-error" role="alert">{errors.email}</p>}
          <label className="field-label" htmlFor="password">비밀번호</label>
          <input
            id="password"
            name="password"
            className="field"
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "password-error" : undefined}
            type="password"
            placeholder={demo ? "테스트용 비밀번호" : signup ? "이메일과 다른 15~128자 비밀번호" : "비밀번호"}
            value={password}
            onChange={(event) => {
              onPasswordChange(event.target.value);
              setErrors((previous) => ({ ...previous, password: undefined }));
            }}
            disabled={busy}
            minLength={demo ? 4 : undefined}
            maxLength={demo ? undefined : 256}
            autoComplete={demo ? "off" : signup ? "new-password" : "current-password"}
            required
          />
          {errors.password && <p className="auth-field-error" id="password-error" role="alert">{errors.password}</p>}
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
