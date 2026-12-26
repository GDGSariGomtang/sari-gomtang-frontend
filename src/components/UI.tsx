import type { ReactNode } from "react";
import type { Category } from "../services/demo";

const assets = {
  bear: "78a33e7b028fb426.png",
  human: "a8acda9905ecde90.png",
  egg: "280ec9b5aea229f0.svg",
  food: "83ae2dc3d2f3bdcd.svg",
};
const stamps: Record<Category, string> = {
  햇살: "7c814995764130aa.svg",
  달빛: "02c7762291674450.svg",
  지혜: "56baab4105dd2307.svg",
  용기: "eac60abce56ce23f.svg",
  사랑: "cdd502203866da30.svg",
};
export function Art({
  kind = "bear",
  height = 250,
}: {
  kind?: string;
  height?: number;
}) {
  const file = assets[kind as keyof typeof assets] ?? assets.bear;
  return (
    <img
      className={"art " + (kind === "egg" ? "egg" : "")}
      style={{ height }}
      src={import.meta.env.BASE_URL + "assets/" + file}
      alt={
        kind === "human"
          ? "성장한 인간 캐릭터"
          : kind === "egg"
            ? "새로운 알"
            : "동화책 속 곰 캐릭터"
      }
    />
  );
}
export function Stamp({
  category,
  size = 44,
}: {
  category: Category;
  size?: number;
}) {
  return (
    <img
      className="stamp"
      src={import.meta.env.BASE_URL + "assets/" + stamps[category]}
      width={size}
      height={size}
      alt={category + " 도장"}
    />
  );
}
export function FoodIcon({
  kind,
  category = "햇살",
  size = 60,
}: {
  kind: "마늘" | "쑥";
  category?: Category;
  size?: number;
}) {
  return kind === "마늘" ? (
    <Stamp category={category} size={size} />
  ) : (
    <img
      className="food-art"
      src={import.meta.env.BASE_URL + "assets/" + assets.food}
      width={size}
      height={size}
      alt={category + " 쑥"}
    />
  );
}
export function Card({
  title,
  children,
  onClick,
  green = false,
}: {
  title: string;
  children?: ReactNode;
  onClick?: () => void;
  green?: boolean;
}) {
  const body = (
    <>
      <strong>{title}</strong>
      {children && <div className="card-copy">{children}</div>}
    </>
  );
  return onClick ? (
    <button
      className={"info-card clickable " + (green ? "green" : "")}
      onClick={onClick}
    >
      {body}
    </button>
  ) : (
    <section className={"info-card " + (green ? "green" : "")}>{body}</section>
  );
}
export function Button({
  children,
  onClick,
  secondary = false,
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      className={"cta " + (secondary ? "secondary" : "")}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
export function Heading({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="heading">
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </div>
  );
}
export function Growth({
  value,
  onClick,
}: {
  value: number;
  onClick?: () => void;
}) {
  return (
    <section className="growth" onClick={onClick}>
      <div className="growth-label">
        <strong>인간이 되기까지</strong>
        <strong>{value} / 21개</strong>
      </div>
      <progress max={21} value={value} />
      <small>아기곰 · 조금 큰 곰 · 어른곰 · 반곰반인간 · 인간</small>
      {onClick && (
        <button
          className="text-button"
          onClick={(e) => {
            e.stopPropagation();
            onClick();
          }}
        >
          성장 단계 보기
        </button>
      )}
    </section>
  );
}
export function Check({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="info-card check">
      <span>
        <strong>{label}</strong>
        {description && <span className="card-copy">{description}</span>}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}
