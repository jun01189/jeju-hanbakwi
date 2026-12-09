// 발표 소개 영상(1단계) — 운영 사이트를 마우스로 직접 시연하는 모습을 소리 없이 녹화합니다(out/silent.mp4, out/marks.json)
// 순서: plan.json(장면 길이) → node record.mjs [장면 id …(시험용)] → node mix.mjs(목소리 · 자막을 얹어 최종 MP4)
// 새 패키지 없이 Chrome(DevTools 프로토콜)과 Node 내장 fetch · WebSocket 만 씁니다.
// 관리자 장면은 녹화용 Chrome 프로필(%TEMP%/jeju-demo-chrome)에 관리자 구글 계정으로 먼저 로그인해 두어야 합니다.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, "out");
const ONLY = process.argv.slice(2);
// 녹화는 조각(seg-첫장면.mp4 + .json)으로 저장 — 오류가 나도 찍은 데까지 남기고, 빠진 장면만 다시 찍어 mix.mjs 가 이어 붙입니다
const SITE = "https://jeju-sool-note-web-three.vercel.app";
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PROFILE = process.env.DEMO_PROFILE || path.join(process.env.TEMP, "jeju-demo-chrome");
const PORT = 9340;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const url = (p) => "file:///" + p.replace(/\\/g, "/");

// ── Chrome 두 탭: demo(사이트) · studio(녹화실) ─────────────────────────
const ADMIN = !ONLY.length || ONLY.some((id) => id.startsWith("admin"));
// 관리자 로그인은 탭 안(sessionStorage)에만 남으므로, 관리자 장면이 있으면 창을 띄워 바로 그 탭에서 로그인합니다
// 이미 띄운 녹화용 Chrome 이 있으면(관리자 로그인이 살아 있는 창) 그대로 다시 씁니다
let targets = await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json()).catch(() => null);
let chrome = null;
if (!targets) {
  chrome = spawn(CHROME, [...(ADMIN ? ["--window-size=1320,860"] : ["--headless=new"]), `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, "--hide-scrollbars", "--no-first-run",
    "--lang=ko-KR", "--allow-file-access-from-files", "--autoplay-policy=no-user-gesture-required",
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore", detached: ADMIN });
  if (ADMIN) chrome.unref();
  for (let i = 0; i < 40 && !targets; i++) { await sleep(500); try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); } catch {} }
}
targets = targets.filter((t) => t.type === "page" && !t.url.startsWith("chrome"));
// 열어 둔 창의 탭을 닫았으면 모자란 만큼 새 탭을 엽니다
while (targets.length < 2) { await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" }); targets = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).filter((t) => t.type === "page" && !t.url.startsWith("chrome")); }
const demoT = targets.find((t) => t.url.startsWith(SITE)) || targets.find((t) => !t.url.includes("studio.html"));
const studioT = targets.find((t) => t !== demoT);

function connect(t) {
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  let id = 0; const pend = new Map(); const on = {};
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method && on[m.method]) on[m.method](m.params); };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, (m) => (m.error ? rej(new Error(method + ": " + m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(expr.slice(0, 80) + " → " + (r.exceptionDetails.exception?.description || "").slice(0, 160)); return r.result.value; };
  return new Promise((r) => (ws.onopen = () => r({ ws, send, ev, on })));
}
const demo = await connect(demoT);
const studio = await connect(studioT);

try {
  // ── 사이트 탭: 1280×720, 위치는 제주시청 근처로 흉내(실제 위치 아님), 이메일 글자는 흐리게 ──
  await demo.send("Page.enable");
  await demo.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await demo.send("Browser.grantPermissions", { origin: SITE, permissions: ["geolocation"] }).catch(() => {});
  await demo.send("Emulation.setGeolocationOverride", { latitude: 33.4996, longitude: 126.5312, accuracy: 30 });
  await demo.send("Page.addScriptToEvaluateOnNewDocument", { source: `
    const mail = /[\\w.+-]+@[\\w-]+\\.[\\w.]+/;
    const hide = () => document.querySelectorAll('body *').forEach(e => { if (e.children.length === 0 && mail.test(e.textContent || '')) e.style.filter = 'blur(6px)'; });
    new MutationObserver(hide).observe(document, { subtree: true, childList: true, characterData: true });` });
  demo.on["Page.screencastFrame"] = (p) => { demo.send("Page.screencastFrameAck", { sessionId: p.sessionId }); studio.ev(`frame("${p.data}")`).catch(() => {}); };
  await demo.send("Page.startScreencast", { format: "jpeg", quality: 82, maxWidth: 1280, maxHeight: 720 });

  // ── 마우스 · 키보드 ───────────────────────────────────────────────
  let mx = 640, my = 400;
  const mouse = (type, x, y, extra = {}) => demo.send("Input.dispatchMouseEvent", { type, x, y, button: "left", ...extra });
  async function move(x, y, ms = 650) {
    const n = Math.max(6, Math.round(ms / 16)), sx = mx, sy = my;
    for (let i = 1; i <= n; i++) {
      const k = i / n, e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; // 처음과 끝은 천천히
      mx = sx + (x - sx) * e; my = sy + (y - sy) * e;
      await mouse("mouseMoved", mx, my); studio.ev(`cursor(${mx},${my})`); await sleep(16);
    }
  }
  const $ = (sel, text) => `[...document.querySelectorAll(${JSON.stringify(sel)})].find(e => e.getClientRects().length > 0 && e.textContent.includes(${JSON.stringify(text)}))`;
  const rect = (el) => demo.ev(`(() => { const r = (${el}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.left, t: r.top, w: r.width, h: r.height }; })()`);
  async function scroll(dy, ms = 900) {
    const n = Math.max(8, Math.round(ms / 30));
    for (let i = 0; i < n; i++) { await mouse("mouseWheel", mx, my, { deltaX: 0, deltaY: dy / n }); await sleep(30); }
    await sleep(250);
  }
  // 요소가 화면 가운데 쪽에 오도록 휠로 내린 뒤 그 가운데 좌표
  async function see(el, at = 0.45) {
    let r = await rect(el);
    if (r.t < 70 || r.t + r.h > 660) { await scroll(r.y - 720 * at, 700); r = await rect(el); }
    return r;
  }
  async function click(el, at) { const r = await see(el, at); await move(r.x, r.y); await sleep(120); await mouse("mousePressed", mx, my, { clickCount: 1 }); studio.ev(`ripple(${mx},${my})`); await mouse("mouseReleased", mx, my, { clickCount: 1 }); await sleep(250); }
  async function hover(el, at) { const r = await see(el, at); await move(r.x, r.y); }
  // 맛 조절 막대를 끌어 원하는 값으로
  async function drag(el, value) {
    const r = await see(el);
    const v = await demo.ev(`(() => { const i = ${el}; return [+i.min, +i.max, +i.value]; })()`);
    const at = (val) => r.l + 8 + ((val - v[0]) / (v[1] - v[0])) * (r.w - 16);
    await move(at(v[2]), r.y); await mouse("mousePressed", mx, my, { clickCount: 1 }); studio.ev(`ripple(${mx},${my})`);
    await move(at(value), r.y, 500); await mouse("mouseReleased", mx, my, { clickCount: 1 }); await sleep(150);
  }
  const enter = async () => { await demo.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" }); await demo.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); };
  async function type(text) { for (const ch of text) { await demo.send("Input.insertText", { text: ch }); await sleep(55); } }
  const go = async (p, wait = 4500) => { await demo.send("Page.navigate", { url: SITE + p }); await sleep(wait); };
  const top = () => demo.ev("window.scrollTo(0, 0), 1");
  // 서버 응답을 기다릴 때: 이미 됐으면 그냥, 아니면 녹화를 멈춘 채 기다렸다가 이어 감
  async function until(expr, ms = 60000) {
    if (await demo.ev(`!!(${expr})`)) return;
    await studio.ev("hold()");
    const t = Date.now();
    while (!(await demo.ev(`!!(${expr})`))) { if (Date.now() - t > ms) throw new Error("기다림 초과: " + expr); await sleep(400); }
    await sleep(900); await studio.ev("go()");
  }
  const rest = async () => { const s = await studio.ev("left()"); if (s > 0) await sleep(s * 1000); await sleep(150); };
  const adult = () => demo.ev(`sessionStorage.setItem('jeju-note-adult','yes'); localStorage.setItem('jeju-note-lang','ko'); 1`);

  // ── 장면: prep(녹화 전 준비) → 목소리와 함께 act(시연) ─────────────────
  let place = ""; // 관리자 장면에서 고를 장소 이름(상태판에서 읽음)
  const TASTE_BTN = $("button", "나의 맛 구조 확인");
  const slider = (n) => `document.querySelectorAll('input[type=range]')[${n}]`;
  const scenes = {
    cover: { prep: async () => { await go("/", 3000); await adult(); await go("/", 6000); await move(600, 420, 10); },
      act: async () => { await move(330, 470, 1600); } },
    home: { act: async () => { await scroll(520, 2600); await sleep(1800); await scroll(560, 2600); await sleep(1500);
      await hover(`document.getElementById('kinds-title')`, 0.3); await sleep(800); await scroll(420, 2200); } },
    "taste-form": { prep: async () => { await go("/taste", 6000); await move(600, 360, 10); },
      act: async () => { await drag(slider(0), 4); await sleep(500); await drag(slider(1), 1); await sleep(500); await drag(slider(2), 2); await sleep(400); await drag(slider(3), 4); } },
    products: { prep: async () => { await go("/products", 6000); },
      act: async () => { await click($("button", "달콤하고"), 0.3); await sleep(700); await hover(`document.querySelectorAll('li.rounded-card')[1]`, 0.55); await sleep(800);
        await click($("button", "깔끔하고 드라이"), 0.3); await sleep(700); await hover(`document.querySelectorAll('li.rounded-card')[0]`, 0.55); } },
    "taste-result": { prep: async () => { await go("/taste", 6000); await demo.ev(`${TASTE_BTN}.scrollIntoView({block:'center'}), 1`); },
      act: async () => { await click(TASTE_BTN); await until($("button", "결과 카드 만들기")); await sleep(300); await scroll(250, 900); } },
    "share-card": { act: async () => { await click($("button", "결과 카드 만들기")); await until(`document.querySelector('[role=dialog] img')`); await hover(`document.querySelector('[role=dialog] img')`); } },
    // 위쪽 동영상이 다 불러와져 선명하게 재생된 뒤에 녹화를 시작하고, 3초쯤 보여 준 다음 만드는 과정으로 내려갑니다
    brewery: { prep: async () => { await go("/brewery", 3000);
        for (let i = 0; i < 40 && !(await demo.ev(`(() => { const v = document.querySelector('video'); return !!v && v.readyState >= 3 && v.currentTime > 2 })()`)); i++) await sleep(500);
        await move(260, 560, 10); await sleep(400); },
      act: async () => { await move(330, 470, 2600); await sleep(300); await scroll(380, 1500); await move(520, 420, 700); } },
    sellers: { prep: async () => { await go("/taste", 6000); await demo.ev(`${TASTE_BTN}.click(), 1`); await sleep(5000);
        await demo.ev(`(() => { const p = ${$("p", "Where to Buy")}; window.scrollTo(0, p.getBoundingClientRect().top + scrollY - 100); return 1 })()`); await sleep(1200); },
      act: async () => { await click(`${$("p", "Where to Buy")}.closest('section').querySelector('button')`); await until(`document.querySelectorAll('[aria-label] li, section ol li').length > 2`); await sleep(400); await scroll(330, 1400); } },
    "sellers-map": { act: async () => { await hover(`[...document.querySelectorAll('a')].find(a => /길찾기/.test(a.textContent) && a.offsetParent)`); await sleep(1200); await scroll(-200, 900); } },
    trip: { prep: async () => { await go("/trip", 6000); },
      act: async () => { const n = await demo.ev(`document.querySelectorAll('fieldset').length`);
        for (let i = 0; i < n; i++) await click(`[...document.querySelectorAll('fieldset')[${i}].querySelectorAll('button')].find(b => !/위치/.test(b.textContent))`); } },
    festivals: { prep: async () => { await go("/", 6000); await demo.ev(`(() => { const s = document.getElementById('festivals-title').closest('section'); window.scrollTo(0, s.getBoundingClientRect().top + scrollY - 90); return 1 })()`); await sleep(1500); },
      act: async () => { await hover(`document.getElementById('festivals-title').closest('section').querySelector('a')`); } },
    "trip-result": { prep: async () => { await go("/trip", 6000); const n = await demo.ev(`document.querySelectorAll('fieldset').length`);
        for (let i = 0; i < n; i++) { await demo.ev(`[...document.querySelectorAll('fieldset')[${i}].querySelectorAll('button')].find(b => !/위치/.test(b.textContent)).click(), 1`); await sleep(300); } },
      act: async () => { await click(`[...document.querySelectorAll('button')].filter(b => !b.disabled && /찾기/.test(b.textContent)).pop()`);
        await until(`[...document.querySelectorAll('h2,h3')].some(h => /양조장$/.test(h.textContent.trim()) || /가기 좋은/.test(h.textContent))`); await scroll(430, 1700); await sleep(800); await scroll(380, 1600); } },
    guide: { prep: async () => { await go("/taste", 6000); },
      act: async () => { await click($("button", "술길 안내")); await sleep(500); await click(`document.querySelector('[role=dialog] input')`); await type("제주시에서 가까운 양조장 알려 줘");
        await demo.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" }); await demo.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
        await until(`document.querySelectorAll('[role=dialog] a, [role=dialog] li').length > 1 && !document.querySelector('[role=dialog] [aria-busy=true]')`);
        // 답이 보이도록 대화창을 천천히 올려 줌
        await hover(`document.querySelector('[role=dialog]')`, 0.45); await sleep(300);
        await demo.ev(`(() => { const d = document.querySelector('[role=dialog]'); const sc = [...d.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 20 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)).sort((a, b) => b.scrollHeight - a.scrollHeight)[0];
          if (!sc) return 0; const last = sc.lastElementChild; const to = Math.min(sc.scrollHeight - sc.clientHeight, last ? last.offsetTop - 12 : sc.scrollHeight); const from = sc.scrollTop, t0 = performance.now();
          const step = () => { const k = Math.min(1, (performance.now() - t0) / 1800); sc.scrollTop = from + (to - from) * (k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2); if (k < 1) requestAnimationFrame(step); }; step(); return 1 })()`);
        await sleep(1900); } },
    // 관리자: 상태판(손봐야 할 곳) → AI 도우미에 문장으로 부탁 → 수정안. 운영 자료가 바뀌지 않도록 '적용'은 가리키기만 합니다.
    admin: { prep: async () => { await go("/admin", 8000); await until($("button", "AI 도우미"));
        await demo.ev(`(() => { const h = ${$("h2", "손봐야 할 곳")}; window.scrollTo(0, h.getBoundingClientRect().top + scrollY - 300); return 1 })()`); await sleep(800); await move(640, 300, 10); },
      act: async () => { await hover($("h2", "손봐야 할 곳"), 0.5); await sleep(700);
        await demo.ev("window.scrollTo(0, 0), 1"); await sleep(300);
        await click($("button", "AI 도우미"), 0.3); await sleep(300);
        await click(`document.querySelector('form input')`, 0.6); await type("돌코롬마켓 소개 글을 여행객이 읽기 쉽게 다듬어 줘"); await enter();
        await until($("button", "적용"), 90000); await hover($("button", "적용"), 0.5); } },
    "admin-why": { act: async () => { await hover($("button", "안 함"), 0.5); await sleep(800);
        const back = await demo.ev(`!!${$("button", "되돌리기")}`); if (back) await hover($("button", "되돌리기"), 0.5); else await scroll(300, 1200); } },
    "admin-trust": { act: async () => { await click(`document.querySelector('form input')`, 0.6); await type("돌코롬마켓 전화번호 확인해 줘"); await enter();
        await until(`[...document.querySelectorAll('p,li,div')].some(e => e.children.length === 0 && /카카오맵과 같은 번호/.test(e.textContent))`, 90000);
        await hover(`[...document.querySelectorAll('p,li,div')].find(e => e.children.length === 0 && /카카오맵과 같은 번호/.test(e.textContent))`, 0.5); } },
    languages: { prep: async () => { await go("/", 6000); },
      act: async () => { await click(`document.querySelector('header select')`); await demo.ev(`(() => { const s = document.querySelector('header select'); s.value = 'en'; s.dispatchEvent(new Event('change', { bubbles: true })); return 1 })()`); await sleep(1800);
        await demo.ev(`(() => { const s = document.querySelector('header select'); s.value = 'zh'; s.dispatchEvent(new Event('change', { bubbles: true })); return 1 })()`); } },
    adult: { prep: async () => { await demo.ev(`localStorage.setItem('jeju-note-lang','ko'); sessionStorage.removeItem('jeju-note-adult'); 1`); await go("/", 6000); await move(640, 300, 10); },
      act: async () => { await hover($("button", "아니오")); await sleep(1200); await hover($("button", "19세 이상")); } },
    closing: { act: async () => { await click($("button", "19세 이상")); await sleep(600); await move(420, 480, 1500); } },
  };

  // 만 19세 확인 · 한국어를 먼저 저장(이 탭이 열려 있는 동안 유지)
  await go("/", 3000); await adult();
  if (ADMIN) {
    await go("/admin", 5000);
    if (!(await demo.ev(`!!${$("button", "AI 도우미")}`))) {
      console.log("관리자 로그인을 기다립니다 — 뜬 Chrome 창에서 '구글로 로그인'을 눌러 주세요(녹화 전이라 영상에 남지 않음)");
      for (let t = Date.now(); !(await demo.ev(`!!${$("button", "AI 도우미")}`).catch(() => false)); await sleep(2000))
        if (Date.now() - t > 30 * 60000) throw new Error("로그인을 30분 동안 기다렸습니다");
      console.log("로그인 확인");
    }
  }
  // ── 녹화실 준비: 목소리 불러오기 ─────────────────────────────────────
  // 장면마다 목소리 길이(아직 없는 목소리는 문장 길이로 어림한 값) — plan.json
  const timeline = JSON.parse(fs.readFileSync(path.join(HERE, "plan.json"), "utf8"));
  await studio.send("Page.navigate", { url: url(path.join(HERE, "studio.html")) });
  await sleep(1500);
  await studio.ev("begin(), 1");

  const marks = {};
  try {
  for (const s of timeline) {
    if (ONLY.length && !ONLY.includes(s.id)) continue;
    const sc = scenes[s.id];
    if (!sc) throw new Error("장면 동작이 없습니다: " + s.id);
    console.log("장면", s.id);
    if (sc.prep) await sc.prep();
    marks[s.id] = await studio.ev(`scene(${s.seconds})`);
    await sc.act();
    await rest();
    await studio.ev("end(), 1");
  }

  } catch (e) { console.error("오류:", e.message); process.exitCode = 1; }
  // ── 저장(찍은 장면이 하나라도 있으면) ─────────────────────────────────
  const ids = Object.keys(marks);
  if (ids.length) {
    const size = await studio.ev("finish()");
    const base = path.join(OUT, "seg-" + ids[0]);
    const CH = 4 * 1024 * 1024;
    const fd = fs.openSync(base + ".mp4", "w");
    for (let i = 0; i * CH < size; i++) fs.writeSync(fd, Buffer.from(await studio.ev(`part(${i}, ${CH})`), "base64"));
    fs.closeSync(fd);
    fs.writeFileSync(base + ".json", JSON.stringify(marks, null, 1));
    console.log("저장:", base + ".mp4", (size / 1048576).toFixed(1) + "MB", ids.join(","));
  }
} finally {
  demo.ws.close(); studio.ws.close();
  if (chrome && !ADMIN) chrome.kill(); // 관리자 창은 로그인을 지키려고 열어 둡니다(다 끝나면 직접 닫기)
}
