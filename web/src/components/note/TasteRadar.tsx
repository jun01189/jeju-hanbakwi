// 5축 맛 프로필 레이더 차트(단맛 · 산미 · 향 강도 · 바디감 · 여운, 0~5).
// 기획안대로 값은 기업이 준 것만 씁니다. 다섯 값이 모두 오기 전에는 다각형을 그리지 않고 축과 '값 대기'만 보여 줍니다.
// 색이 아니라 글자(표)로도 같은 값을 읽을 수 있게 아래에 표를 함께 둡니다.
import type { NoteTasteAxis } from "@/lib/types";
import { hasFullTaste, PENDING, radarPoint, TASTE_AXES } from "@/lib/note/pure";

const SIZE = 240;
const CENTER = SIZE / 2;
const RADIUS = 80;
const MAX = 5;

export function TasteRadar({ taste }: { taste: Record<NoteTasteAxis, number | null> }) {
  const full = hasFullTaste(taste);
  const count = TASTE_AXES.length;
  const ring = (level: number) =>
    TASTE_AXES.map((_, i) => radarPoint(i, count, (RADIUS * level) / MAX, CENTER).join(",")).join(" ");
  const shape = full
    ? TASTE_AXES.map(({ key }, i) => radarPoint(i, count, (RADIUS * (taste[key] as number)) / MAX, CENTER).join(",")).join(" ")
    : null;

  return (
    <figure className="space-y-3">
      <div className="relative mx-auto w-full max-w-xs">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={full ? "맛 프로필 차트" : "맛 프로필 차트 — 기업 제공 값 대기"} className="w-full">
          {[1, 2, 3, 4, 5].map((level) => (
            <polygon key={level} points={ring(level)} fill="none" stroke="var(--color-line)" strokeWidth={1} />
          ))}
          {TASTE_AXES.map(({ key, label }, i) => {
            const [x, y] = radarPoint(i, count, RADIUS, CENTER);
            const [lx, ly] = radarPoint(i, count, RADIUS + 22, CENTER);
            return (
              <g key={key}>
                <line x1={CENTER} y1={CENTER} x2={x} y2={y} stroke="var(--color-line)" strokeWidth={1} />
                <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fontSize={11} fill="var(--color-muted)">
                  {label}
                </text>
              </g>
            );
          })}
          {shape && (
            <polygon points={shape} fill="var(--color-primary)" fillOpacity={0.18} stroke="var(--color-primary)" strokeWidth={2}>
              <title>{TASTE_AXES.map(({ key, label }) => `${label} ${taste[key]}`).join(" · ")}</title>
            </polygon>
          )}
        </svg>
        {!full && (
          <p className="absolute inset-0 flex items-center justify-center">
            <span className="rounded-pill bg-surface px-3 py-1 text-xs font-semibold text-primary-dark shadow-sm">기업 제공 값 대기</span>
          </p>
        )}
      </div>
      <table className="w-full text-sm">
        <caption className="sr-only">맛 프로필 값</caption>
        <tbody className="divide-y divide-line">
          {TASTE_AXES.map(({ key, label }) => (
            <tr key={key}>
              <th scope="row" className="py-1.5 text-left font-medium text-muted">
                {label}
              </th>
              <td className={`py-1.5 text-right ${taste[key] === null ? "text-primary-dark" : ""}`}>{taste[key] ?? PENDING}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="text-xs text-muted">0~5 기준. 수치는 기업이 제공한 값만 씁니다.</figcaption>
    </figure>
  );
}
