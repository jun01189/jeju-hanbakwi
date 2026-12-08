// 취향 결과 공유 카드(1080 × 1350, 인스타그램 세로 비율)를 브라우저 캔버스로 그립니다.
// 새 라이브러리 없이 그리고, 색 · 글꼴은 globals.css 의 토큰을 그대로 읽어 씁니다(값을 여기서 따로 정하지 않음).
// 술 사진은 같은 주소(/drinks/…)라 캔버스에 그려도 이미지로 내보낼 수 있습니다.
import { axisPercent } from "./pure";

export type ShareCardAxis = { low: string; high: string; value: number };
export type ShareCardData = {
  eyebrow: string; // MY JEJU SOOL
  lead: string; // 나의 제주 술은
  name: string;
  maker: string | null;
  category: string;
  abv: string; // "15%" · "도수 미확인"
  match: string; // 맛 구조 일치 94%
  axes: ShareCardAxis[]; // 내가 고른 맛 구조
  brand: string; // 제주 술 이야기 노트
  site: string; // 주소(host)
  notice: string; // 만 19세 이상 · 지나친 음주는 건강을 해칩니다
  photoUrl: string | null;
};

export const CARD_W = 1080;
export const CARD_H = 1350;

/** globals.css 의 색 · 글꼴 토큰 읽기 */
function tokens() {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  return {
    ink: v("--color-ink", "#1c2324"),
    muted: v("--color-muted", "#5f6b6a"),
    primary: v("--color-primary", "#7b1e2c"),
    gold: v("--color-gold", "#a8844c"),
    line: v("--color-line", "#e3e8e7"),
    sand: v("--color-sand", "#f4f6f6"),
    moss: v("--color-moss", "#5d6b55"),
    olive: v("--color-olive", "#46512c"),
    page: v("--color-page", "#ffffff"),
    serif: v("--font-serif", "serif"),
    sans: v("--font-sans", "sans-serif"),
  };
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null); // 사진이 없어도 카드는 그립니다(첫 글자로 대신)
    img.src = url;
  });
}

/** 너비에 맞을 때까지 글자 크기를 줄여 한 줄로 */
function fitFont(ctx: CanvasRenderingContext2D, text: string, weight: string, family: string, start: number, maxWidth: number, min = 40) {
  let size = start;
  do {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 4;
  } while (size > min);
  return size;
}

function spaced(ctx: CanvasRenderingContext2D, px: number) {
  // 자간(letterSpacing)은 최신 브라우저만 — 없으면 그냥 넘어갑니다
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
}

/** 아래쪽 오름 능선 — 제주 느낌을 아주 옅게 */
function oreum(ctx: CanvasRenderingContext2D, color: string, alpha: number, points: [number, number][]) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, CARD_H);
  ctx.lineTo(0, points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const [px, py] = points[i - 1];
    const [x, y] = points[i];
    ctx.quadraticCurveTo(px + (x - px) / 2, Math.min(py, y) - 40, x, y);
  }
  ctx.lineTo(CARD_W, CARD_H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export async function drawShareCard(canvas: HTMLCanvasElement, data: ShareCardData): Promise<void> {
  const c = tokens();
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");

  // 글꼴이 다 불러와진 뒤에 그려야 글자가 기본 글꼴로 찍히지 않습니다
  await Promise.all([
    document.fonts.load(`700 80px ${c.serif}`, data.name + data.lead + data.brand),
    document.fonts.load(`400 30px ${c.sans}`, data.maker ?? "가"),
    document.fonts.load(`600 24px ${c.sans}`, data.category),
  ]).catch(() => undefined);
  const photo = data.photoUrl ? await loadImage(data.photoUrl) : null;

  // 바탕 · 오름 능선 · 두 겹 금테
  ctx.fillStyle = c.page;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  oreum(ctx, c.moss, 0.07, [[0, 1200], [260, 1120], [520, 1175], [760, 1100], [1080, 1160]]);
  oreum(ctx, c.olive, 0.06, [[0, 1250], [330, 1205], [640, 1240], [900, 1190], [1080, 1225]]);
  ctx.strokeStyle = c.gold;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, CARD_W - 80, CARD_H - 80);
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 1;
  ctx.strokeRect(54, 54, CARD_W - 108, CARD_H - 108);
  ctx.globalAlpha = 1;

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const cx = CARD_W / 2;

  // 머리말
  ctx.fillStyle = c.gold;
  ctx.font = `600 24px ${c.sans}`;
  spaced(ctx, 9);
  ctx.fillText(data.eyebrow, cx, 140);
  spaced(ctx, 0);
  ctx.fillRect(cx - 90, 166, 70, 1.5);
  ctx.fillRect(cx + 20, 166, 70, 1.5);
  ctx.save();
  ctx.translate(cx, 167);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-5, -5, 10, 10);
  ctx.restore();
  ctx.fillStyle = c.muted;
  ctx.font = `400 32px ${c.serif}`;
  ctx.fillText(data.lead, cx, 228);

  // 술 사진 — 옅은 원 안에 병을 통째로(잘라 내지 않음)
  const py = 450;
  const r = 165;
  ctx.fillStyle = c.sand;
  ctx.beginPath();
  ctx.arc(cx, py, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = c.gold;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, py, r + 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  if (photo) {
    const boxW = 230;
    const boxH = 290;
    const scale = Math.min(boxW / photo.width, boxH / photo.height);
    const w = photo.width * scale;
    const h = photo.height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, py, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalCompositeOperation = "multiply"; // 사진의 흰 바탕이 원 색에 녹아들게
    ctx.drawImage(photo, cx - w / 2, py - h / 2, w, h);
    ctx.restore();
  } else {
    ctx.fillStyle = c.primary;
    ctx.font = `700 150px ${c.serif}`;
    ctx.textBaseline = "middle";
    ctx.fillText(data.name.slice(0, 1), cx, py + 6);
    ctx.textBaseline = "alphabetic";
  }

  // 이름 · 양조장
  ctx.fillStyle = c.ink;
  const nameSize = fitFont(ctx, data.name, "700", c.serif, 84, 860);
  ctx.fillText(data.name, cx, 715 + (84 - nameSize) / 3);
  if (data.maker) {
    ctx.fillStyle = c.muted;
    ctx.font = `400 30px ${c.sans}`;
    ctx.fillText(data.maker, cx, 770);
  }

  // 분류 알약
  ctx.font = `600 24px ${c.sans}`;
  const pillW = Math.min(ctx.measureText(data.category).width + 56, 860);
  ctx.fillStyle = c.primary;
  ctx.beginPath();
  ctx.roundRect(cx - pillW / 2, 800, pillW, 48, 24);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillText(data.category, cx, 833);

  // 도수 · 맛 구조 일치
  ctx.font = `600 46px ${c.serif}`;
  const abvW = ctx.measureText(data.abv).width;
  ctx.font = `600 26px ${c.sans}`;
  const matchW = ctx.measureText(data.match).width;
  const gap = 36;
  const start = cx - (abvW + gap + matchW) / 2;
  ctx.textAlign = "left";
  ctx.fillStyle = c.primary;
  ctx.font = `600 46px ${c.serif}`;
  ctx.fillText(data.abv, start, 925);
  ctx.fillStyle = c.gold;
  ctx.font = `600 26px ${c.sans}`;
  ctx.fillText(data.match, start + abvW + gap, 920);
  ctx.fillRect(start + abvW + gap / 2 - 0.75, 888, 1.5, 40);

  // 내가 고른 맛 구조 — 양 끝 말 사이의 가는 선 위에 점 하나
  const rowY = 1000;
  const lineX1 = 400;
  const lineX2 = 680;
  data.axes.forEach((axis, i) => {
    const y = rowY + i * 46;
    ctx.font = `400 24px ${c.sans}`;
    ctx.fillStyle = c.muted;
    ctx.textAlign = "right";
    ctx.fillText(axis.low, lineX1 - 24, y + 8);
    ctx.textAlign = "left";
    ctx.fillText(axis.high, lineX2 + 24, y + 8);
    ctx.fillStyle = c.line;
    ctx.fillRect(lineX1, y - 1, lineX2 - lineX1, 2);
    for (let k = 0; k <= 5; k++) {
      ctx.beginPath();
      ctx.arc(lineX1 + ((lineX2 - lineX1) * k) / 5, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    const x = lineX1 + ((lineX2 - lineX1) * axisPercent(axis.value)) / 100;
    ctx.fillStyle = c.primary;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.line;
  });

  // 아래 — 사이트 이름 · 주소 · 안내
  ctx.textAlign = "center";
  ctx.fillStyle = c.ink;
  ctx.font = `700 30px ${c.serif}`;
  ctx.fillText(data.brand, cx, 1226);
  ctx.fillStyle = c.muted;
  ctx.font = `400 20px ${c.sans}`;
  ctx.fillText(`${data.site} · ${data.notice}`, cx, 1262);
}

/** 캔버스를 PNG 파일로 */
export function canvasToFile(canvas: HTMLCanvasElement, fileName: string): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(new File([blob], fileName, { type: "image/png" })) : reject(new Error("blob"))), "image/png");
  });
}
