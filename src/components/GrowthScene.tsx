import { Art } from "./UI";
import { stageName } from "../services/demo";

type Props = { growth: number; height?: number; feeding?: boolean };

/** Distinct stage illustrations; entirely local SVG, no asset/network dependency. */
export function GrowthScene({ growth, height = 250, feeding = false }: Props) {
  if (growth >= 21) return <Art kind="human" height={height} />;
  const stage = growth >= 15 ? 3 : growth >= 9 ? 2 : growth >= 4 ? 1 : 0;
  const scale = [0.80, 0.93, 1.05, 1.07][stage];
  const halfHuman = stage === 3;
  return (
    <div className={"stage-scene stage-scene-" + stage + (feeding ? " is-feeding" : "")}
      style={{ height }} role="img" aria-label={stageName(growth) + " 캐릭터의 모습"}>
      <svg viewBox="0 0 360 250" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="wall-scene" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#f9e8c8" /><stop offset="1" stopColor="#f3cf9e" />
          </linearGradient>
          <linearGradient id="fur-scene" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#dcae79" /><stop offset="1" stopColor="#b78257" />
          </linearGradient>
          <linearGradient id="shirt-scene" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor={halfHuman ? "#f6eacb" : "#b5c997"} />
            <stop offset="1" stopColor={halfHuman ? "#d5b989" : "#7f9e73"} />
          </linearGradient>
          <radialGradient id="light-scene">
            <stop stopColor="#fff9d8" /><stop offset="1" stopColor="#fff9d8" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="360" height="250" fill="url(#wall-scene)" />
        <circle cx="290" cy="43" r="100" fill="url(#light-scene)" />
        <g opacity=".85">
          <rect x="247" y="25" width="83" height="119" rx="42" fill="#bd8861" />
          <rect x="254" y="32" width="69" height="104" rx="35" fill="#c6dfc0" />
          <path d="M286 33v103M254 80h69" stroke="#d8a576" strokeWidth="5" />
          <path d="M255 124Q267 100 280 112T323 94v43h-69" fill="#a0c59a" />
          <path d="M254 111Q273 78 294 107T323 100" stroke="#81ad81" strokeWidth="4" fill="none" />
        </g>
        <path d="M0 195H360V250H0Z" fill="#dbb58c" />
        <path d="M0 198H360" stroke="#c99d72" strokeWidth="4" />
        <ellipse cx="180" cy="221" rx="125" ry="18" fill="#af8d6c" opacity=".22" />
        <ellipse cx="180" cy="222" rx="110" ry="19" fill="#efe0b6" stroke="#d4c394" strokeWidth="3" />
        <g transform="translate(29 130)">
          <path d="M11 64Q-12 16 4-4Q24 10 21 45Q24 10 38-9Q53 14 32 65" fill="#74945d" />
          <path d="M17 62Q4 22 22 0M25 61Q35 22 37 2" stroke="#4c7547" strokeWidth="2" fill="none" />
          <rect x="3" y="58" width="33" height="24" rx="4" fill="#bb8d67" />
        </g>
        <g transform="translate(308 183)" fill="#89a66c">
          <path d="M0 18Q-15-10-23 3Q-19 20 0 23" />
          <path d="M0 18Q13-14 20-2Q17 19 0 23" />
          <path d="M0 18Q7-9 3-20Q-6-8 0 23" />
        </g>
        <g className="stage-character" transform={`translate(180 157) scale(${scale})`}>
          <ellipse cx="0" cy="64" rx={halfHuman ? 57 : 75} ry="13" fill="#946d4f" opacity=".20"/>
          {halfHuman ? (
            <>
              <path d="M-39 3Q-55 35-46 62Q0 80 48 60Q57 33 38 3Z" fill="url(#shirt-scene)" stroke="#b78c66" strokeWidth="3"/>
              <path d="M-32 45L-26 79M33 45L26 79" stroke="#c39c7c" strokeWidth="18" strokeLinecap="round" />
              <path d="M-43 9Q-73 25-63 54M43 9Q74 25 62 52" stroke="#c39c7c" strokeWidth="16" strokeLinecap="round" fill="none"/>
              <rect x="-12" y="-26" width="24" height="27" rx="11" fill="#e9c6a0"/>
              <ellipse cx="0" cy="-66" rx="52" ry="54" fill="#efcda8" stroke="#a97b54" strokeWidth="3"/>
              <circle cx="-43" cy="-106" r="17" fill="#c49a72" stroke="#a97b54" strokeWidth="3"/>
              <circle cx="42" cy="-106" r="17" fill="#c49a72" stroke="#a97b54" strokeWidth="3"/>
              <path d="M-51-66Q-57-132 0-126Q59-130 51-63Q27-86 17-108Q0-85-21-106Q-31-79-51-66Z" fill="#876647"/>
              <path d="M-47-64Q-35-95-19-94Q-5-70 5-99Q19-82 33-95Q45-89 47-64" fill="none" stroke="#a07b57" strokeWidth="5"/>
              <circle cx="-18" cy="-60" r="4" fill="#433228"/><circle cx="19" cy="-60" r="4" fill="#433228"/>
              <ellipse cx="-33" cy="-42" rx="11" ry="6" fill="#e9a79c" opacity=".8"/>
              <ellipse cx="34" cy="-42" rx="11" ry="6" fill="#e9a79c" opacity=".8"/>
              <path d="M-7-36Q0-29 7-36" stroke="#8d5542" strokeWidth="2.8" strokeLinecap="round" fill="none"/>
              <rect x="-8" y="13" width="16" height="24" rx="5" fill="#d8bc90"/>
              <circle cy="19" r="2.5" fill="#92674e"/><circle cy="29" r="2.5" fill="#92674e"/>
            </>
          ) : (
            <>
              <ellipse cy="11" rx={stage===0?62:68} ry={stage===0?68:75} fill="url(#fur-scene)" stroke="#a77a51" strokeWidth="3"/>
              <ellipse cy="22" rx="33" ry="41" fill="#f3dfbf" />
              {stage >= 1 && (
                <path d="M-52-10Q0 2 52-10L45 46Q0 68-45 46Z" fill="url(#shirt-scene)" stroke="#799568" strokeWidth="2" opacity=".95"/>
              )}
              {stage === 2 && <><path d="M-17 5L-17 45M17 5L17 45" stroke="#f5e7cb" strokeWidth="7" strokeLinecap="round"/><rect x="-7" y="28" width="14" height="14" rx="3" fill="#d3a86c"/></>}
              <ellipse cx="-62" cy="12" rx="23" ry="36" transform="rotate(24 -62 12)" fill="#c89864" stroke="#a77a51" strokeWidth="3"/>
              <ellipse cx="62" cy="12" rx="23" ry="36" transform="rotate(-24 62 12)" fill="#c89864" stroke="#a77a51" strokeWidth="3"/>
              <ellipse cx="-34" cy="66" rx="31" ry="18" fill="#c49462" stroke="#a77a51" strokeWidth="2.5"/>
              <ellipse cx="34" cy="66" rx="31" ry="18" fill="#c49462" stroke="#a77a51" strokeWidth="2.5"/>
              <circle cx="-47" cy="-83" r="26" fill="#c89968" stroke="#a77a51" strokeWidth="3"/>
              <circle cx="47" cy="-83" r="26" fill="#c89968" stroke="#a77a51" strokeWidth="3"/>
              <circle cx="-47" cy="-83" r="13" fill="#e7b7a0"/><circle cx="47" cy="-83" r="13" fill="#e7b7a0"/>
              <ellipse cy="-65" rx={stage===0?68:72} ry={stage===0?64:70} fill="url(#fur-scene)" stroke="#a77a51" strokeWidth="3"/>
              <ellipse cy="-42" rx="29" ry="21" fill="#f2debd"/>
              <circle cx="-26" cy="-70" r="5" fill="#4c3528"/><circle cx="26" cy="-70" r="5" fill="#4c3528"/>
              <ellipse cx="-43" cy="-51" rx="13" ry="8" fill="#e9a19c" opacity=".85"/>
              <ellipse cx="43" cy="-51" rx="13" ry="8" fill="#e9a19c" opacity=".85"/>
              <path d="M-9-51Q0-58 9-51Q0-39-9-51Z" fill="#5e3f30"/>
              <path d="M-7-39Q0-30 7-39" stroke="#5e3f30" strokeWidth="2.3" fill="none" strokeLinecap="round"/>
              {stage===1 && <><path d="M-58-7Q0 8 58-8" stroke="#cf6f56" strokeWidth="11" fill="none"/><path d="M47-12L58 28" stroke="#cf6f56" strokeWidth="12" strokeLinecap="round"/></>}
              {stage===2 && <><path d="M-32-128Q0-138 32-128L42-109Q0-100-42-109Z" fill="#a7be80" stroke="#778e63" strokeWidth="2"/><rect x="-27" y="-134" width="54" height="14" rx="6" fill="#a7be80"/></>}
            </>
          )}
        </g>
        <g opacity=".85" fill="#fff6cd">
          <path d="M80 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/>
          <path d="M220 39l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/>
        </g>
      </svg>
      <span className="scene-stage-label">{stageName(growth)}</span>
    </div>
  );
}
