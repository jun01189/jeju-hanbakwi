// 발표 소개 영상(2단계) — 소리 없는 시연 영상에 목소리 · 자막을 얹어 최종 MP4 를 만듭니다
// 순서: narration.py(out/*.wav · out/timeline.json) · record.mjs(out/silent.mp4 · out/marks.json) → node mix.mjs
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, "out");
const MP4 = path.join(HERE, "..", "..", "portfolio", "제주술이야기노트 소개영상.mp4");
const PORT = 9341;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const url = (p) => "file:///" + p.replace(/\\/g, "/");

const timeline = JSON.parse(fs.readFileSync(path.join(OUT, "timeline.json"), "utf8"));
const plan = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(HERE, "plan.json"), "utf8")).map((s) => [s.id, s.seconds]));
// 녹화 조각(seg-*.json): 한 장면이 여러 조각에 있으면 나중에 찍은 것을 씁니다
const segFiles = fs.readdirSync(OUT).filter((f) => /^seg-.*\.json$/.test(f)).map((f) => path.join(OUT, f)).sort((a, b) => fs.statSync(a).mtimeMs - fs.statSync(b).mtimeMs);
const owner = {};
for (const f of segFiles) for (const [id, mark] of Object.entries(JSON.parse(fs.readFileSync(f, "utf8")))) owner[id] = { f, mark };
const segs = [];
for (const s of timeline) {
  const o = owner[s.id];
  if (!o) throw new Error("녹화에 없는 장면: " + s.id);
  // 목소리가 녹화 때 잡아 둔 길이보다 길면 다음 장면 목소리와 겹칩니다
  if (s.seconds > plan[s.id] + 0.25) console.warn(`주의: ${s.id} 목소리 ${s.seconds}초 > 장면 ${plan[s.id]}초`);
  const last = segs[segs.length - 1];
  const scene = { ...s, mark: o.mark, wav: url(path.join(OUT, s.id + ".wav")) };
  if (last && last.f === o.f) last.scenes.push(scene); else segs.push({ f: o.f, src: url(o.f.replace(/\.json$/, ".mp4")), scenes: [scene] });
}
// 조각 안에서 쓰지 않는(다시 찍은) 장면이 시작하는 곳에서 그 조각을 끊습니다
for (const g of segs) {
  const all = Object.values(JSON.parse(fs.readFileSync(g.f, "utf8"))).sort((a, b) => a - b);
  const lastMark = Math.max(...g.scenes.map((s) => s.mark));
  g.end = all.find((m) => m > lastMark) ?? null;
}
// 중간에 끼운 조각(다시 찍은 한 장면)은 목소리가 끝나고 1초 뒤에 끊어 전체가 3분을 넘지 않게 합니다
for (const g of segs.slice(0, -1)) if (g.end === null) { const s = g.scenes[g.scenes.length - 1]; g.end = s.mark + 0.15 + s.seconds + 1.0; }
console.log("조각:", segs.map((g) => path.basename(g.f) + "(" + g.scenes.length + ")").join(" → "));

const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${process.env.TEMP}/jeju-mix-chrome`,
  "--allow-file-access-from-files", "--autoplay-policy=no-user-gesture-required", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "about:blank"], { stdio: "ignore" });
let list;
for (let i = 0; i < 40 && !list; i++) { await sleep(500); try { list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); } catch {} }
const ws = new WebSocket(list.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 300)); return r.result.value; };

try {
  await send("Page.navigate", { url: url(path.join(HERE, "mix.html")) });
  await sleep(1500);
  await ev(`setup(${JSON.stringify(segs)})`);
  console.log("영상을 틀며 목소리 · 자막을 얹는 중…");
  const size = await ev("run()");
  const CH = 4 * 1024 * 1024;
  const fd = fs.openSync(MP4, "w");
  for (let i = 0; i * CH < size; i++) fs.writeSync(fd, Buffer.from(await ev(`part(${i}, ${CH})`), "base64"));
  fs.closeSync(fd);
  console.log("저장:", MP4, (size / 1048576).toFixed(1) + "MB");
  if (size >= 20 * 1048576) console.warn("주의: 20MB 를 넘습니다");
} finally {
  ws.close(); chrome.kill();
}
