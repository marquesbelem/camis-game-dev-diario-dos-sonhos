"use client";

import { useId } from "react";
import { TIERS } from "@/lib/gamification";

interface MascotSvgProps {
  stage: number;
  className?: string;
}

const STAGE_EMBLEMS = ["+", "[ ]", "★", "X", "◆", "♛"] as const;

export function MascotSvg({ stage, className = "h-full w-full" }: MascotSvgProps) {
  const uid = useId().replace(/:/g, "");
  const safeStage = Math.max(0, Math.min(TIERS.length - 1, stage));
  const tier = TIERS[safeStage];
  const [c1, c2, c3] = tier.colors;
  const gradId = `mGrad-${uid}-${safeStage}`;
  const glowId = `mGlow-${uid}-${safeStage}`;
  const bodyRx = 18 + safeStage * 1.5;

  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={c3} />
          <stop offset="52%" stopColor={c2} />
          <stop offset="100%" stopColor={c1} />
        </linearGradient>
        <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow
            dx="0"
            dy="2"
            stdDeviation={safeStage >= 3 ? 3 : 1.5}
            floodColor={c2}
            floodOpacity="0.55"
          />
        </filter>
      </defs>
      <g filter={`url(#${glowId})`}>
        {safeStage >= 3 && (
          <>
            <path
              d="M12 22 L14 17 L16 22 L21 24 L16 26 L14 31 L12 26 L7 24 Z"
              fill={tier.spark}
            />
            <path
              d="M84 18 L85.5 14 L87 18 L91 19.5 L87 21 L85.5 25 L84 21 L80 19.5 Z"
              fill={c3}
            />
          </>
        )}
        {safeStage >= 4 && (
          <path
            d="M16 52 Q3 37 14 26 Q22 35 22 48 Z M84 52 Q97 37 86 26 Q78 35 78 48 Z"
            fill={c3}
            opacity="0.92"
          />
        )}
        {safeStage >= 3 ? (
          <path
            d="M26 22 L35 10 L50 20 L65 10 L74 22 Z"
            fill={c2}
            stroke="#0F172A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        ) : safeStage >= 1 ? (
          <>
            <line
              x1="50"
              y1="26"
              x2="50"
              y2="15"
              stroke="#0F172A"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle
              cx="50"
              cy="13"
              r="4.5"
              fill={c3}
              stroke="#0F172A"
              strokeWidth="2"
            />
          </>
        ) : null}

        <rect
          x="20"
          y="26"
          width="60"
          height="58"
          rx={bodyRx}
          fill={`url(#${gradId})`}
          stroke="#0F172A"
          strokeWidth="2.4"
        />
        <path
          d="M27 32 Q50 28 73 32"
          stroke="rgba(255,255,255,0.6)"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
        {safeStage >= 2 ? (
          <>
            <rect
              x="28"
              y="40"
              width="44"
              height="14"
              rx="7"
              fill="#0F172A"
              opacity="0.9"
            />
            <circle cx="39" cy="47" r="3.6" fill={tier.spark} />
            <circle cx="61" cy="47" r="3.6" fill={tier.spark} />
          </>
        ) : (
          <>
            <circle cx="38" cy="46" r="5" fill="#0F172A" />
            <circle cx="62" cy="46" r="5" fill="#0F172A" />
            <circle cx="39.5" cy="44.5" r="1.6" fill="#FFFFFF" />
            <circle cx="63.5" cy="44.5" r="1.6" fill="#FFFFFF" />
          </>
        )}
        <path
          d="M38 64 Q50 73 62 64"
          stroke="#0F172A"
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
        <text
          x="50"
          y="79"
          textAnchor="middle"
          fontSize="10"
          fontFamily="var(--font-display), sans-serif"
          fill="#FFFFFF"
        >
          {STAGE_EMBLEMS[safeStage]}
        </text>
      </g>
    </svg>
  );
}
