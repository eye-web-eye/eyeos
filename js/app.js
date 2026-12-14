// =========================================================================
// 1. КРИПТОГРАФИЯ И МОРЗЕ
// =========================================================================
function sha256(str) {
  const bytes = new TextEncoder().encode(str);
  const K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const w = new Uint32Array(64);
  for (let i = 0; i < paddedLen; i += 64) {
    for (let j = 0; j < 16; j++) w[j] = view.getUint32(i + j * 4, false);
    for (let j = 16; j < 64; j++) {
      const s0 = rotr(w[j - 15], 7) ^ rotr(w[j - 15], 18) ^ (w[j - 15] >>> 3);
      const s1 = rotr(w[j - 2], 17) ^ rotr(w[j - 2], 19) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let j = 0; j < 64; j++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ ((~e) & g);
      const temp1 = (h + S1 + ch + K[j] + w[j]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H[0]=(H[0]+a)>>>0; H[1]=(H[1]+b)>>>0; H[2]=(H[2]+c)>>>0; H[3]=(H[3]+d)>>>0;
    H[4]=(H[4]+e)>>>0; H[5]=(H[5]+f)>>>0; H[6]=(H[6]+g)>>>0; H[7]=(H[7]+h)>>>0;
  }
  return H.map(x => x.toString(16).padStart(8, "0")).join("");
}

const MORSE_MAP = {
  a: ".-", b: "-...", c: "-.-.", d: "-..", e: ".", f: "..-.",
  g: "--.", h: "....", i: "..", j: ".---", k: "-.-", l: ".-..",
  m: "--", n: "-.", o: "---", p: ".--.", q: "--.-", r: ".-.",
  s: "...", t: "-", u: "..-", v: "...-", w: ".--", x: "-..-",
  y: "-.--", z: "--.."
};

function textToMorse(str) {
  return [...str.toLowerCase()].map(ch => MORSE_MAP[ch] || "").filter(Boolean).join(" ");
}

function checkDebugSecret(input) {
  const target = [120, 75, 31, 28, 29, 24, 25, 30];
  if (input.length !== target.length) return false;
  for (let i = 0; i < target.length; i++) {
    if ((input.charCodeAt(i) ^ 42) !== target[i]) return false;
  }
  return true;
}

// =========================================================================
// 2. СОСТОЯНИЕ И УТИЛИТЫ
// =========================================================================
const desktop = document.getElementById("desktop");
const desktopIconsEl = document.getElementById("desktopIcons");
const marqueeBox = document.getElementById("marqueeBox");
const pageStage = document.getElementById("pageStage");
const tbTasks = document.getElementById("tbTasks");
const startBtn = document.getElementById("startBtn");
const startMenu = document.getElementById("startMenu");
const startMenuItems = document.getElementById("startMenuItems");
const ctxMenu = document.getElementById("ctxMenu");
const toastStack = document.getElementById("toastStack");
const levelTag = document.getElementById("levelTag");
const smLevel = document.getElementById("smLevel");
const vhsBtn = document.getElementById("vhsBtn");
const soundBtn = document.getElementById("soundBtn");
const trayClock = document.getElementById("trayClock");
const scareOverlay = document.getElementById("scareOverlay");

let state = loadState();
let soundOn = true;
let audioCtx = null;
let cmdHistory = [];
let historyIdx = -1;
let inputLocked = false;
let eyesTracking = false;

let termLogEl = null, cliInputEl = null, promptLabelEl = null, noteCmdsListEl = null, noteCountEl = null;

function createDefaultState() {
  return {
    level: 0, debug: false, vhs: false, theme: "default", corrupt: false, flipped: false,
    unlockedApps: [], enteredCommands: [...BASE_NOTE_COMMANDS]
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(PUZZLE_CONFIG.storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.enteredCommands)) parsed.enteredCommands = [...BASE_NOTE_COMMANDS];
      if (!Array.isArray(parsed.unlockedApps)) parsed.unlockedApps = [];
      return parsed;
    }
  } catch (_) {}
  return createDefaultState();
}

function saveState() {
  try { localStorage.setItem(PUZZLE_CONFIG.storageKey, JSON.stringify(state)); } catch (_) {}
  applyVisualState();
  renderDesktopIcons();
  renderStartMenu();
  renderDeskNote();
}

function recordValidCommand(cmdStr) {
  const normalized = cmdStr.trim().replace(/\s+/g, " ").toLowerCase();
  if (!normalized) return;
  if (!state.enteredCommands.some(c => c.toLowerCase() === normalized)) {
    state.enteredCommands.push(normalized);
    saveState();
  }
}

function showToast(text) {
  const t = document.createElement("div");
  t.className = "toast";
  t.innerHTML = text;
  toastStack.appendChild(t);
  setTimeout(() => { t.style.opacity = "0"; t.style.transition = "opacity 0.3s"; setTimeout(() => t.remove(), 300); }, 2800);
}

function applyVisualState() {
  if (state.debug) {
    levelTag.textContent = "DEBUG (MAX)";
    levelTag.style.color = "#fbbf24"; levelTag.style.borderColor = "#fbbf24";
    smLevel.textContent = "DEBUG";
    if (promptLabelEl) promptLabelEl.textContent = "debug@eyeos:~#";
  } else {
    const lvl = LEVELS[state.level] || LEVELS[0];
    levelTag.textContent = `${lvl.label} (${lvl.id}/5)`;
    levelTag.style.color = lvl.color; levelTag.style.borderColor = lvl.color;
    smLevel.textContent = lvl.label;
    if (promptLabelEl) promptLabelEl.textContent = lvl.prompt;
  }

  document.body.classList.remove("theme-crimson", "theme-void", "theme-matrix");
  if (state.theme && state.theme !== "default") document.body.classList.add(`theme-${state.theme}`);
  document.body.classList.toggle("vhs-mode", !!state.vhs);
  document.body.classList.toggle("corrupt-mode", !!state.corrupt);
  document.body.classList.toggle("flipped-mode", !!state.flipped);

  vhsBtn.textContent = state.vhs ? "VHS: ON ●" : "VHS: OFF";
  vhsBtn.classList.toggle("on", !!state.vhs);
  updateClock();
}

function updateClock() {
  if (state.vhs) {
    trayClock.textContent = "14.09.1997"; trayClock.style.color = "#f87171";
  } else {
    const d = new Date();
    trayClock.textContent = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
    trayClock.style.color = "";
  }
}
setInterval(updateClock, 1000);

function getAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

function beep(freq = 640, dur = 0.05, type = "square", vol = 0.04) {
  if (!soundOn) return;
  try {
    const ctx = getAudioCtx(), osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + dur);
  } catch (_) {}
}

function playScreamerSound(dur = 0.65) {
  if (!soundOn) return;
  try {
    const ctx = getAudioCtx(), now = ctx.currentTime;
    [135, 193, 620, 890].forEach(f => {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = "sawtooth"; osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * 1.45, now + dur);
      g.gain.setValueAtTime(0.07, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g); g.connect(ctx.destination); osc.start(now); osc.stop(now + dur);
    });
    const bufSize = ctx.sampleRate * dur, buf = ctx.createBuffer(1, bufSize, ctx.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(); noise.buffer = buf;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(0.12, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(ng); ng.connect(ctx.destination); noise.start(now);
  } catch (_) {}
}

function triggerGlitch(shake = false) {
  document.body.classList.add("glitch-fx");
  if (shake) document.body.classList.add("shake-fx");
  setTimeout(() => document.body.classList.remove("glitch-fx", "shake-fx"), 430);
}

// =========================================================================
// 3. МЕНЕДЖЕР ОКОН EyeOS
// =========================================================================
const openWindows = new Map();
let topZ = 20;
let cascadeStep = 0;
let lastVisibleBeforeMinAll = [];

function focusWindow(id) {
  const entry = openWindows.get(id);
  if (!entry) return;
  entry.el.classList.remove("minimized");
  entry.el.style.zIndex = ++topZ;
  openWindows.forEach((v, k) => {
    const isMin = v.el.classList.contains("minimized");
    v.el.classList.toggle("focused", k === id);
    v.tbBtn.classList.toggle("active", k === id && !isMin);
    v.tbBtn.classList.toggle("minimized", isMin);
  });
}

function minimizeWindow(id) {
  const entry = openWindows.get(id);
  if (!entry) return;
  entry.el.classList.add("minimized");
  entry.el.classList.remove("focused");
  entry.tbBtn.classList.remove("active");
  entry.tbBtn.classList.add("minimized");
}

function toggleMaximizeWindow(id) {
  const entry = openWindows.get(id);
  if (!entry) return;
  const isMax = entry.el.classList.toggle("maximized");
  const maxBtn = entry.el.querySelector(".win-btn.max");
  if (maxBtn) maxBtn.textContent = isMax ? "❐" : "□";
  focusWindow(id);
}

function closeWindow(id) {
  const entry = openWindows.get(id);
  if (!entry) return;
  entry.el.remove();
  entry.tbBtn.remove();
  openWindows.delete(id);
}

function toggleMinimizeAll() {
  if (openWindows.size === 0) return;
  const visibleIds = [];
  openWindows.forEach((v, k) => {
    if (!v.el.classList.contains("minimized")) visibleIds.push(k);
  });
  if (visibleIds.length > 0) {
    lastVisibleBeforeMinAll = visibleIds;
    visibleIds.forEach(minimizeWindow);
    beep(420, 0.04, "sine");
  } else {
    const toRestore = lastVisibleBeforeMinAll.length
      ? lastVisibleBeforeMinAll.filter(id => openWindows.has(id))
      : [...openWindows.keys()];
    toRestore.forEach(id => focusWindow(id));
    beep(680, 0.04, "sine");
  }
}

function cascadeWindows() {
  let step = 0;
  const dw = desktop.clientWidth || window.innerWidth;
  const dh = desktop.clientHeight || (window.innerHeight - 46);
  openWindows.forEach((entry, id) => {
    entry.el.classList.remove("maximized", "minimized");
    const maxBtn = entry.el.querySelector(".win-btn.max");
    if (maxBtn) maxBtn.textContent = "□";
    const x = Math.min(40 + step * 32, Math.max(10, dw - entry.el.offsetWidth - 16));
    const y = Math.min(24 + step * 30, Math.max(10, dh - entry.el.offsetHeight - 16));
    entry.el.style.left = `${x}px`;
    entry.el.style.top = `${y}px`;
    focusWindow(id);
    step++;
  });
}

function createAppWindow({ id, title, icon, width = 380, height = 340, minWidth = 260, minHeight = 160, x, y, onMount }) {
  if (openWindows.has(id)) {
    focusWindow(id);
    return openWindows.get(id);
  }
  const dw = desktop.clientWidth || window.innerWidth;
  const dh = desktop.clientHeight || (window.innerHeight - 46);
  const w = Math.min(width, dw - 24);
  const h = Math.min(height, dh - 24);
  let posX = typeof x === "number" ? x : Math.min(125 + (cascadeStep % 5) * 28, Math.max(12, dw - w - 16));
  let posY = typeof y === "number" ? y : Math.min(24 + (cascadeStep % 5) * 26, Math.max(12, dh - h - 16));
  if (typeof x !== "number") cascadeStep++;
  posX = Math.max(8, Math.min(posX, dw - w - 8));
  posY = Math.max(8, Math.min(posY, dh - h - 8));

  const win = document.createElement("div");
  win.className = "os-window";
  win.style.width = `${w}px`; win.style.height = `${h}px`;
  win.style.left = `${posX}px`; win.style.top = `${posY}px`;
  win.style.zIndex = ++topZ;
  win.innerHTML = `
    <div class="os-titlebar">
      <div class="win-title-left"><span class="dot"></span><span class="win-title-text">${icon} ${title}</span></div>
      <div class="win-actions">
        <button class="win-btn min" type="button" title="Свернуть">—</button>
        <button class="win-btn max" type="button" title="Развернуть">□</button>
        <button class="win-btn close" type="button" title="Закрыть">✕</button>
      </div>
    </div>
    <div class="os-body"></div>
    <div class="os-resizer" title="Изменить размер"></div>
  `;

  const tbBtn = document.createElement("button");
  tbBtn.type = "button"; tbBtn.className = "tb-task"; tbBtn.textContent = `${icon} ${title}`;
  tbBtn.addEventListener("click", () => {
    const isMin = win.classList.contains("minimized");
    const isFocused = win.classList.contains("focused");
    if (isMin || !isFocused) focusWindow(id);
    else minimizeWindow(id);
  });
  tbTasks.appendChild(tbBtn);

  win.addEventListener("pointerdown", () => focusWindow(id));
  win.querySelector(".min").addEventListener("click", (e) => { e.stopPropagation(); minimizeWindow(id); });
  win.querySelector(".max").addEventListener("click", (e) => { e.stopPropagation(); toggleMaximizeWindow(id); });
  win.querySelector(".close").addEventListener("click", (e) => { e.stopPropagation(); closeWindow(id); });

  const bar = win.querySelector(".os-titlebar");
  bar.addEventListener("dblclick", (e) => { if (!e.target.closest(".win-actions")) toggleMaximizeWindow(id); });

  let dragging = false, startX = 0, startY = 0, origX = 0, origY = 0;
  bar.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".win-actions") || win.classList.contains("maximized")) return;
    dragging = true; startX = e.clientX; startY = e.clientY;
    origX = parseFloat(win.style.left) || 0; origY = parseFloat(win.style.top) || 0;
    bar.setPointerCapture(e.pointerId);
  });
  bar.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const maxW = (desktop.clientWidth || window.innerWidth) - win.offsetWidth - 4;
    const maxH = (desktop.clientHeight || window.innerHeight - 46) - win.offsetHeight - 4;
    win.style.left = `${Math.max(4, Math.min(origX + (e.clientX - startX), maxW))}px`;
    win.style.top = `${Math.max(4, Math.min(origY + (e.clientY - startY), maxH))}px`;
  });
  bar.addEventListener("pointerup", () => { dragging = false; });

  const resizer = win.querySelector(".os-resizer");
  let resizing = false, rStartX = 0, rStartY = 0, origW = 0, origH = 0;
  resizer.addEventListener("pointerdown", (e) => {
    if (win.classList.contains("maximized")) return;
    e.stopPropagation(); resizing = true; rStartX = e.clientX; rStartY = e.clientY;
    origW = win.offsetWidth; origH = win.offsetHeight; resizer.setPointerCapture(e.pointerId);
  });
  resizer.addEventListener("pointermove", (e) => {
    if (!resizing) return;
    const maxW = (desktop.clientWidth || window.innerWidth) - (parseFloat(win.style.left) || 0) - 6;
    const maxH = (desktop.clientHeight || window.innerHeight - 46) - (parseFloat(win.style.top) || 0) - 6;
    win.style.width = `${Math.max(minWidth, Math.min(origW + (e.clientX - rStartX), maxW))}px`;
    win.style.height = `${Math.max(minHeight, Math.min(origH + (e.clientY - rStartY), maxH))}px`;
  });
  resizer.addEventListener("pointerup", () => { resizing = false; });

  desktop.appendChild(win);
  const bodyEl = win.querySelector(".os-body");
  const entry = { el: win, body: bodyEl, tbBtn };
  openWindows.set(id, entry);
  focusWindow(id);
  if (onMount) onMount(bodyEl);
  return entry;
}

// =========================================================================
// 4. ПРИЛОЖЕНИЯ И ПАПКИ EyeOS
// =========================================================================
function openRegistryFile(fileId) {
  const f = FILES_REGISTRY.find(x => x.id === fileId);
  if (!f) return;
  if (state.level < f.minLevel && !state.debug) {
    beep(180, 0.14, "sawtooth");
    showToast(`Требуется уровень <b>${LEVELS[f.minLevel]?.label || f.minLevel}</b>`);
    return;
  }
  createAppWindow({
    id: `file-${f.id}`, title: f.name, icon: FOLDER_TYPES[f.type].icon, width: 420, height: 300,
    onMount: (body) => {
      if (f.type === "text") {
        body.innerHTML = `<div class="app-pad" style="white-space:pre-wrap; color:#e2e8f0;">${f.content || "Пусто"}</div>`;
      } else if (f.type === "video") {
        body.innerHTML = f.youtubeId
          ? `<iframe src="https://www.youtube.com/embed/${f.youtubeId}" style="width:100%;height:100%;border:none;" allowfullscreen></iframe>`
          : `<div class="app-pad" style="color:var(--muted);">Укажите <code>youtubeId</code> в <code>js/data.js</code>.</div>`;
      } else if (f.type === "audio") {
        body.innerHTML = f.src
          ? `<div class="app-pad"><audio controls src="${f.src}" style="width:100%;"></audio></div>`
          : `<div class="app-pad" style="color:var(--muted);">Укажите <code>src</code> в <code>js/data.js</code>.</div>`;
      } else if (f.type === "image") {
        body.innerHTML = f.src
          ? `<div class="app-pad"><img src="${f.src}" style="max-width:100%;border-radius:8px;" /></div>`
          : `<div class="app-pad" style="color:var(--muted);">Укажите <code>src</code> в <code>js/data.js</code>.</div>`;
      }
    }
  });
}

const APPS = {
  terminal: {
    id: "app-terminal", title: "Terminal.exe", icon: "⌨️",
    open: () => {
      const dw = desktop.clientWidth || window.innerWidth;
      const w = Math.min(460, dw - 24);
      const win = createAppWindow({
        id: "app-terminal", title: "Terminal // NODE 14:09", icon: "⌨️",
        width: w, height: 420, x: Math.max(12, dw - w - 22), y: 20,
        onMount: (body) => {
          body.innerHTML = `
            <div class="term-log" id="termLog"></div>
            <form class="input-bar" id="cliForm">
              <span class="prompt" id="promptLabel">guest@eyeos:~$</span>
              <input type="text" class="cli-input" id="cliInput" placeholder="Введите команду..." autocomplete="off" />
            </form>
          `;
          termLogEl = body.querySelector("#termLog");
          cliInputEl = body.querySelector("#cliInput");
          promptLabelEl = body.querySelector("#promptLabel");

          body.querySelector("#cliForm").addEventListener("submit", (e) => {
            e.preventDefault(); handleCommand(cliInputEl.value); cliInputEl.value = "";
          });

          const AC_BASE = ["help", "levels", "vhs", "clear", "reset"];
          const AC_DEBUG = ["event radar", "event cctv", "event keypad", "event power", "event twitch", "event eyes", "event screamer", "event blackout", "event stalker", "event breach", "theme default", "theme crimson", "theme void", "theme matrix", "corrupt", "flip", "restore", "unlock ", "debug off"];

          cliInputEl.addEventListener("keydown", (e) => {
            if (e.key === "ArrowUp" && historyIdx < cmdHistory.length - 1) { e.preventDefault(); cliInputEl.value = cmdHistory[++historyIdx]; }
            else if (e.key === "ArrowDown") { e.preventDefault(); cliInputEl.value = historyIdx > 0 ? cmdHistory[--historyIdx] : (historyIdx = -1, ""); }
            else if (e.key === "Tab") {
              e.preventDefault();
              const v = cliInputEl.value.toLowerCase();
              const list = state.debug ? [...AC_BASE, ...AC_DEBUG] : AC_BASE;
              const m = list.find(c => c.startsWith(v));
              if (m) cliInputEl.value = m;
            }
          });
          addLine("Соединение установлено. Введите <b>help</b>.", "ok");
          applyVisualState();
        }
      });
      if (cliInputEl) cliInputEl.focus();
      return win;
    }
  },

  note: {
    id: "app-note", title: "Note.txt", icon: "📄",
    open: () => {
      const dw = desktop.clientWidth || window.innerWidth;
      const dh = desktop.clientHeight || (window.innerHeight - 46);
      const w = Math.min(460, dw - 24);
      return createAppWindow({
        id: "app-note", title: "Листок // Команды", icon: "📄",
        width: w, height: 175, x: Math.max(12, dw - w - 22), y: Math.min(454, Math.max(20, dh - 190)),
        onMount: (body) => {
          body.innerHTML = `
            <div class="note-body">
              <div style="display:flex; justify-content:space-between; color:#fbbf24; font-weight:700;">
                <span>ЗАПИСАННЫЕ КОМАНДЫ</span><span id="noteCount">5 шт.</span>
              </div>
              <div class="note-cmds-list" id="noteCmdsList"></div>
              <div class="desk-note-morse" aria-label="Скрытое сообщение">..-. .-. --- --.. . -. .-- --- .-. .-.. -..</div>
            </div>
          `;
          noteCmdsListEl = body.querySelector("#noteCmdsList");
          noteCountEl = body.querySelector("#noteCount");
          renderDeskNote();
        }
      });
    }
  },

  folder: {
    id: "app-folder", title: "Проводник", icon: "📁",
    open: (startType = "text") => {
      const entry = createAppWindow({
        id: "app-folder", title: `Папка // ${FOLDER_TYPES[startType]?.title || "Файлы"}`, icon: "📁",
        width: 400, height: 330,
        onMount: (body) => {
          let curType = startType;
          body.innerHTML = `<div class="app-pad"><div class="folder-tabs" id="fTabs"></div><div class="file-list" id="fList"></div></div>`;
          const tabs = body.querySelector("#fTabs"), list = body.querySelector("#fList");

          function render() {
            const titleEl = entry.el.querySelector(".win-title-text");
            if (titleEl) titleEl.textContent = `📁 Папка // ${FOLDER_TYPES[curType].title}`;

            tabs.innerHTML = Object.entries(FOLDER_TYPES).map(([k, v]) =>
              `<button class="mini-btn ${k === curType ? "active" : ""}" data-t="${k}">${v.icon} ${v.title}</button>`
            ).join("");

            const files = FILES_REGISTRY.filter(f => f.type === curType);
            list.innerHTML = files.length ? files.map(f => {
              const locked = state.level < f.minLevel && !state.debug;
              return `<div class="file-row ${locked ? "locked" : ""}" data-id="${f.id}">
                <span>${locked ? "🔒" : FOLDER_TYPES[f.type].icon} ${f.name}</span>
                <span style="color:var(--muted); font-size:0.68rem;">${locked ? `LVL ${f.minLevel}` : "ОТКРЫТЬ"}</span>
              </div>`;
            }).join("") : `<div style="color:var(--muted);">Папка пуста.</div>`;

            tabs.querySelectorAll("[data-t]").forEach(b => b.addEventListener("click", () => { curType = b.dataset.t; render(); }));
            list.querySelectorAll(".file-row").forEach(r => r.addEventListener("dblclick", () => openRegistryFile(r.dataset.id)));
          }
          render();
        }
      });
      return entry;
    }
  },

  sysinfo: {
    id: "app-sysinfo", title: "System.info", icon: "ℹ",
    open: () => createAppWindow({
      id: "app-sysinfo", title: "Свойства EyeOS", icon: "ℹ", width: 340, height: 240,
      onMount: (body) => {
        const lvl = state.debug ? "DEBUG (MAX)" : `${(LEVELS[state.level] || LEVELS[0]).label} (${state.level}/5)`;
        body.innerHTML = `
          <div class="app-pad">
            <div style="color:var(--accent); font-weight:700; font-size:0.9rem;">EyeOS Workstation v2.0</div>
            <div style="color:var(--muted); line-height:1.6;">
              • <b>Узел:</b> NODE 14:09<br>
              • <b>Доступ:</b> ${lvl}<br>
              • <b>Хост:</b> ${window.location.hostname || "local (file://)"}<br>
              • <b>Управление:</b> двойной клик открывает иконки и файлы, Alt+D сворачивает/разворачивает все окна.
            </div>
          </div>
        `;
      }
    })
  },

  twitch: {
    id: "app-twitch", title: "Twitch.app", icon: "📺",
    open: (initialChannel) => {
      const targetCh = (initialChannel || TWITCH_CHANNELS[0].channel).toLowerCase().trim();
      return createAppWindow({
        id: "app-twitch", title: "Twitch // Live Monitor", icon: "📺",
        width: 560, height: 420, minWidth: 420, minHeight: 360,
        onMount: (body) => {
          let currentCh = targetCh, showChat = false;
          body.innerHTML = `
            <div class="tw-bar">
              ${TWITCH_CHANNELS.map(c => `<button class="mini-btn tw-ch-btn" data-ch="${c.channel}">${c.label}</button>`).join("")}
              <input type="text" class="tw-input" id="twCustomInput" placeholder="Другой канал..." />
              <button class="mini-btn" id="twGoBtn">OK</button>
              <button class="mini-btn" id="twChatBtn" style="margin-left:auto;">Чат: OFF</button>
            </div>
            <div class="tw-stage" id="twStage"></div>
          `;
          const stage = body.querySelector("#twStage"), customInp = body.querySelector("#twCustomInput"), chatBtn = body.querySelector("#twChatBtn");
          function renderPlayer() {
            body.querySelectorAll(".tw-ch-btn").forEach(b => b.classList.toggle("active", b.dataset.ch === currentCh));
            const host = window.location.hostname, isLocal = window.location.protocol === "file:" || !host;
            if (isLocal) {
              stage.innerHTML = `<div class="tw-warn"><div style="color:var(--red); font-weight:700;">[ТРЕБУЕТСЯ HTTPS / GITHUB PAGES]</div><div>Загрузите на GitHub Pages или откройте через localhost для просмотра <b>${currentCh}</b>.</div><a class="mini-btn active" href="https://www.twitch.tv/${encodeURIComponent(currentCh)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Открыть twitch.tv/${currentCh} ↗</a></div>`;
              return;
            }
            const parent = encodeURIComponent(host);
            stage.innerHTML = `
              <iframe class="tw-iframe" src="https://player.twitch.tv/?channel=${encodeURIComponent(currentCh)}&parent=${parent}&muted=false" allowfullscreen allow="autoplay; fullscreen"></iframe>
              ${showChat ? `<iframe class="tw-chat" src="https://www.twitch.tv/embed/${encodeURIComponent(currentCh)}/chat?parent=${parent}&darkpopout"></iframe>` : ""}
            `;
          }
          body.querySelectorAll(".tw-ch-btn").forEach(btn => btn.addEventListener("click", () => { currentCh = btn.dataset.ch; beep(680, 0.04, "sine"); renderPlayer(); }));
          body.querySelector("#twGoBtn").addEventListener("click", () => { const v = customInp.value.trim().toLowerCase(); if (!v) return; currentCh = v; beep(680, 0.04, "sine"); renderPlayer(); });
          customInp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); body.querySelector("#twGoBtn").click(); } });
          chatBtn.addEventListener("click", () => { showChat = !showChat; chatBtn.textContent = showChat ? "Чат: ON" : "Чат: OFF"; chatBtn.classList.toggle("active", showChat); renderPlayer(); });
          renderPlayer();
        }
      });
    }
  },

  radar: {
    id: "app-radar", title: "Radar.app", icon: "📡",
    open: () => createAppWindow({
      id: "app-radar", title: "Радар аномалий // Клевер", icon: "📡", width: 370, height: 335,
      onMount: (body) => {
        body.innerHTML = `
          <div class="app-pad">
            <canvas width="340" height="205" class="ext-canvas" id="extRadarCanvas"></canvas>
            <div class="ctrl-strip">
              <button class="mini-btn active" data-range="2200">2200м</button>
              <button class="mini-btn" data-range="5000">5000м</button>
              <button class="mini-btn" id="radarPingBtn" style="margin-left:auto; color:var(--gold); border-color:var(--gold);">[ PING ]</button>
            </div>
            <div id="radarTargetInfo" style="color:var(--muted);">Кликните по точке или нажмите PING.</div>
          </div>
        `;
        const canvas = body.querySelector("#extRadarCanvas"), ctx = canvas.getContext("2d"), info = body.querySelector("#radarTargetInfo");
        let range = 2200, angle = 0, pingRadius = 0, pinging = false;
        const targets = [
          { nx: 0.22, ny: -0.35, color: "#38bdf8", name: "МИП-06", desc: "Калибровка протокола • 110°C" },
          { nx: -0.45, ny: 0.22, color: "#facc15", name: "Клевер", desc: "Метеостанция • Поиск аномалий" },
          { nx: -0.25, ny: -0.58, color: "#f87171", name: "Портал", desc: "Координаты: -650 -420" },
          { nx: 0.56, ny: 0.4, color: "#e879f9", name: "Бункер ???", desc: "Координаты: -34 -6 996" }
        ];
        body.querySelectorAll("[data-range]").forEach(b => b.addEventListener("click", () => { body.querySelectorAll("[data-range]").forEach(x => x.classList.remove("active")); b.classList.add("active"); range = parseInt(b.dataset.range, 10); }));
        body.querySelector("#radarPingBtn").addEventListener("click", () => { pinging = true; pingRadius = 4; beep(980, 0.12, "sine"); info.innerHTML = `<span style="color:var(--green);">[PING] Объектов: ${targets.length}</span>`; });
        canvas.addEventListener("click", (e) => {
          const rect = canvas.getBoundingClientRect(), mx = (e.clientX - rect.left) * (canvas.width / rect.width), my = (e.clientY - rect.top) * (canvas.height / rect.height);
          const cx = canvas.width / 2, cy = canvas.height / 2, maxR = 86, scale = 2200 / range;
          const hit = targets.find(t => Math.hypot(mx - (cx + t.nx * maxR * scale), my - (cy + t.ny * maxR * scale)) < 16);
          if (hit) { beep(760, 0.06); info.innerHTML = `<b style="color:${hit.color};">[${hit.name}]</b> ${hit.desc}`; }
        });
        function loop() {
          if (!document.body.contains(canvas)) return;
          const w = canvas.width, h = canvas.height, cx = w / 2, cy = h / 2, maxR = 86;
          ctx.fillStyle = "rgba(3, 5, 8, 0.25)"; ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = "rgba(56, 189, 248, 0.2)"; ctx.lineWidth = 1;
          [28, 57, 86].forEach(r => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); });
          ctx.beginPath(); ctx.moveTo(cx - maxR - 6, cy); ctx.lineTo(cx + maxR + 6, cy); ctx.moveTo(cx, cy - maxR - 6); ctx.lineTo(cx, cy + maxR + 6); ctx.stroke();
          angle += 0.03; ctx.strokeStyle = "rgba(52, 211, 153, 0.8)"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR); ctx.stroke();
          if (pinging) { pingRadius += 2.6; ctx.strokeStyle = `rgba(250, 204, 21, ${Math.max(0, 1 - pingRadius / maxR)})`; ctx.beginPath(); ctx.arc(cx, cy, pingRadius, 0, Math.PI * 2); ctx.stroke(); if (pingRadius >= maxR) pinging = false; }
          const scale = 2200 / range;
          targets.forEach(t => { const px = cx + t.nx * maxR * scale, py = cy + t.ny * maxR * scale; ctx.fillStyle = t.color; ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill(); ctx.font = "9px JetBrains Mono, monospace"; ctx.fillText(t.name, px + 7, py + 3); });
          requestAnimationFrame(loop);
        }
        loop();
      }
    })
  },

  cctv: {
    id: "app-cctv", title: "CCTV.app", icon: "📹",
    open: () => createAppWindow({
      id: "app-cctv", title: "CCTV // Сеть камер 1997", icon: "📹", width: 375, height: 370,
      onMount: (body) => {
        body.innerHTML = `
          <div class="app-pad">
            <canvas width="345" height="135" class="ext-canvas" id="cctvMain"></canvas>
            <div class="ctrl-strip"><span id="cctvStatus" style="color:var(--red); font-weight:700;">● CAM-01 КОРИДОР</span><button class="mini-btn" id="nvgBtn" style="margin-left:auto;">[ NVG: OFF ]</button></div>
            <div class="cctv-grid">
              <div class="cctv-cell selected" data-cam="0"><canvas width="160" height="56" class="ext-canvas" style="border:none;"></canvas><span class="cctv-label">CAM-01 КОРИДОР</span></div>
              <div class="cctv-cell" data-cam="1"><canvas width="160" height="56" class="ext-canvas" style="border:none;"></canvas><span class="cctv-label">CAM-02 ЛЕС</span></div>
              <div class="cctv-cell" data-cam="2"><canvas width="160" height="56" class="ext-canvas" style="border:none;"></canvas><span class="cctv-label">CAM-03 ОБСЕРВ.</span></div>
              <div class="cctv-cell" data-cam="3"><canvas width="160" height="56" class="ext-canvas" style="border:none;"></canvas><span class="cctv-label">CAM-04 [СЕКРЕТ]</span></div>
            </div>
          </div>
        `;
        const mainCanvas = body.querySelector("#cctvMain"), mCtx = mainCanvas.getContext("2d"), statusEl = body.querySelector("#cctvStatus"), nvgBtn = body.querySelector("#nvgBtn"), cells = [...body.querySelectorAll(".cctv-cell")];
        const names = ["● CAM-01 КОРИДОР", "● CAM-02 ЛЕС", "● CAM-03 ОБСЕРВ.", "● CAM-04 [СЕКРЕТ]"];
        let selected = 0, nvg = false, tick = 0;
        cells.forEach(c => c.addEventListener("click", () => { cells.forEach(x => x.classList.remove("selected")); c.classList.add("selected"); selected = parseInt(c.dataset.cam, 10); statusEl.textContent = names[selected]; beep(600, 0.04); }));
        nvgBtn.addEventListener("click", () => { nvg = !nvg; nvgBtn.textContent = nvg ? "[ NVG: ON ]" : "[ NVG: OFF ]"; nvgBtn.classList.toggle("active", nvg); beep(820, 0.05, "sine"); });
        function drawCamScene(ctx, w, h, camIdx, isMain) {
          ctx.fillStyle = nvg ? "#021409" : "#050609"; ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = nvg ? "#34d399" : "#64748b"; ctx.lineWidth = isMain ? 2 : 1;
          if (camIdx === 0) { ctx.strokeRect(w * 0.35, h * 0.25, w * 0.3, h * 0.5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.35, h * 0.25); ctx.moveTo(w, 0); ctx.lineTo(w * 0.65, h * 0.25); ctx.stroke(); }
          else if (camIdx === 1) { for (let i = 1; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(w * (i / 6), h); ctx.lineTo(w * (i / 6), h * 0.3); ctx.stroke(); } }
          else if (camIdx === 2) { ctx.beginPath(); ctx.arc(w / 2, h * 0.8, w * 0.25, Math.PI, 0); ctx.stroke(); }
          else { ctx.strokeStyle = nvg ? "#4ade80" : "#581c87"; ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w * 0.22, h * 0.2, 0, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = nvg ? "#4ade80" : "#3b0764"; ctx.beginPath(); ctx.arc(w / 2, h / 2, h * 0.1, 0, Math.PI * 2); ctx.fill(); if (nvg && isMain) { ctx.fillStyle = "#4ade80"; ctx.font = "bold 16px JetBrains Mono, monospace"; ctx.fillText("PIN: 1997", w / 2 - 44, h - 12); } }
          ctx.fillStyle = nvg ? "rgba(74, 222, 128, 0.12)" : "rgba(255, 255, 255, 0.08)";
          for (let i = 0; i < (isMain ? 26 : 9); i++) ctx.fillRect(Math.random() * w, Math.random() * h, Math.random() * 14, 1);
          if (isMain) { ctx.fillStyle = nvg ? "#4ade80" : "#f87171"; ctx.font = "10px JetBrains Mono, monospace"; ctx.fillText(`14.09.1997 // 11:20:${String(Math.floor(tick / 30) % 60).padStart(2, "0")}`, 10, 16); }
        }
        function loop() { if (!document.body.contains(mainCanvas)) return; tick++; drawCamScene(mCtx, mainCanvas.width, mainCanvas.height, selected, true); cells.forEach((cell, idx) => { const c = cell.querySelector("canvas"); drawCamScene(c.getContext("2d"), c.width, c.height, idx, false); }); requestAnimationFrame(loop); }
        loop();
      }
    })
  },

  keypad: {
    id: "app-keypad", title: "Keypad.app", icon: "🔐",
    open: () => createAppWindow({
      id: "app-keypad", title: "Кодовый замок (PIN)", icon: "🔐", width: 280, height: 325,
      onMount: (body) => {
        body.innerHTML = `<div class="app-pad"><div class="pin-display" id="pinDisplay">____</div><div class="pin-grid">${[1,2,3,4,5,6,7,8,9,"CLR",0,"OK"].map(k => `<button class="pin-key" type="button" data-k="${k}">${k}</button>`).join("")}</div><div id="pinMsg" style="color:var(--muted);">Введите 4-значный PIN.</div></div>`;
        let pin = ""; const disp = body.querySelector("#pinDisplay"), msg = body.querySelector("#pinMsg");
        body.querySelectorAll(".pin-key").forEach(btn => btn.addEventListener("click", () => {
          const k = btn.dataset.k;
          if (k === "CLR") { pin = ""; beep(340, 0.04); disp.textContent = "____"; return; }
          if (k === "OK") {
            if (pin === "1997") { beep(980, 0.16, "sine"); msg.style.color = "var(--green)"; msg.innerHTML = `<b>[ОТКРЫТО]</b> Код 1997 принят.`; }
            else { beep(170, 0.16, "sawtooth"); triggerGlitch(true); msg.style.color = "var(--red)"; msg.textContent = "НЕВЕРНЫЙ PIN!"; pin = ""; }
            disp.textContent = pin.padEnd(4, "_"); return;
          }
          if (pin.length < 4) { pin += k; beep(660 + parseInt(k, 10) * 20, 0.03); disp.textContent = pin.padEnd(4, "_"); }
        }));
      }
    })
  },

  power: {
    id: "app-power", title: "Power.app", icon: "⚡",
    open: () => createAppWindow({
      id: "app-power", title: "Узлы питания станции", icon: "⚡", width: 340, height: 300,
      onMount: (body) => {
        const nodes = [{ name: "Узел A (Реактор)", val: 35, on: false }, { name: "Узел B (Резерв)", val: 15, on: false }, { name: "Узел C (Маяк)", val: 40, on: false }, { name: "Узел D (Антенна)", val: 25, on: false }];
        body.innerHTML = `<div class="app-pad"><div style="display:flex; justify-content:space-between;"><span>Нагрузка:</span><b id="powerRead" style="color:var(--accent);">0% / 100%</b></div><div class="power-meter"><div class="power-fill" id="powerFill"></div></div><div id="breakersList" style="display:flex; flex-direction:column; gap:6px;"></div><div id="powerMsg" style="color:var(--muted);">Подайте ровно 100% питания.</div></div>`;
        const list = body.querySelector("#breakersList"), read = body.querySelector("#powerRead"), fill = body.querySelector("#powerFill"), msg = body.querySelector("#powerMsg");
        function render() {
          list.innerHTML = nodes.map((n, idx) => `<div class="breaker-row"><span>${n.name} <small style="color:var(--muted);">(+${n.val}%)</small></span><button class="switch-btn ${n.on ? "on" : ""}" data-idx="${idx}">${n.on ? "ON" : "OFF"}</button></div>`).join("");
          const total = nodes.reduce((s, n) => s + (n.on ? n.val : 0), 0);
          read.textContent = `${total}% / 100%`; fill.style.width = `${Math.min(total, 100)}%`;
          if (total === 100) { fill.style.background = "var(--green)"; read.style.color = "var(--green)"; msg.style.color = "var(--green)"; msg.innerHTML = `<b>[СИНХРОНИЗАЦИЯ 100%]</b> Питание подано.`; beep(920, 0.16, "sine"); }
          else if (total > 100) { fill.style.background = "var(--red)"; read.style.color = "var(--red)"; msg.style.color = "var(--red)"; msg.textContent = "ПЕРЕГРУЗКА!"; triggerGlitch(true); beep(190, 0.15, "sawtooth"); }
          else { fill.style.background = "var(--accent)"; read.style.color = "var(--accent)"; msg.style.color = "var(--muted)"; msg.textContent = "Подайте ровно 100% питания."; }
          list.querySelectorAll(".switch-btn").forEach(btn => btn.addEventListener("click", () => { const i = parseInt(btn.dataset.idx, 10); nodes[i].on = !nodes[i].on; beep(nodes[i].on ? 720 : 420, 0.04); render(); }));
        }
        render();
      }
    })
  }
};

function unlockAndOpenApp(appKey, arg) {
  if (!state.unlockedApps.includes(appKey)) { state.unlockedApps.push(appKey); saveState(); }
  APPS[appKey].open(arg);
  showToast(`Запущено приложение <b>${APPS[appKey].title}</b>`);
}

function getAvailableAppKeys() {
  const base = ["terminal", "note"];
  const extras = state.debug ? ["radar", "cctv", "keypad", "power", "twitch"] : state.unlockedApps;
  return [...new Set([...base, ...extras])].filter(k => APPS[k]);
}

function renderDesktopIcons() {
  const keys = getAvailableAppKeys();
  desktopIconsEl.innerHTML = "";

  keys.forEach(k => {
    const app = APPS[k];
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "d-icon";
    btn.innerHTML = `<div class="d-icon-glyph">${app.icon}</div><div class="d-icon-name">${app.title}</div>`;
    btn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      desktopIconsEl.querySelectorAll(".d-icon").forEach(x => x.classList.remove("selected"));
      btn.classList.add("selected");
      if (e.pointerType === "touch") { beep(680, 0.03, "sine"); app.open(); }
    });
    btn.addEventListener("dblclick", (e) => { e.stopPropagation(); beep(680, 0.03, "sine"); app.open(); });
    desktopIconsEl.appendChild(btn);
  });

  // Автоматические папки по типам файлов
  Object.entries(FOLDER_TYPES).forEach(([typeKey, info]) => {
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "d-icon";
    btn.innerHTML = `<div class="d-icon-glyph">${info.icon}</div><div class="d-icon-name">${info.title}</div>`;
    btn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      desktopIconsEl.querySelectorAll(".d-icon").forEach(x => x.classList.remove("selected"));
      btn.classList.add("selected");
      if (e.pointerType === "touch") { beep(680, 0.03, "sine"); APPS.folder.open(typeKey); }
    });
    btn.addEventListener("dblclick", (e) => { e.stopPropagation(); beep(680, 0.03, "sine"); APPS.folder.open(typeKey); });
    desktopIconsEl.appendChild(btn);
  });
}

function renderStartMenu() {
  const keys = getAvailableAppKeys();
  startMenuItems.innerHTML = "";
  keys.forEach(k => {
    const app = APPS[k];
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "sm-item";
    btn.innerHTML = `<span>${app.icon}</span><span>${app.title}</span>`;
    btn.addEventListener("click", () => { startMenu.classList.remove("open"); startBtn.classList.remove("open"); app.open(); });
    startMenuItems.appendChild(btn);
  });
}

function addLine(html, cls = "") {
  if (!termLogEl) return null;
  const div = document.createElement("div");
  div.className = `line ${cls}`; div.innerHTML = html;
  termLogEl.appendChild(div); termLogEl.scrollTop = termLogEl.scrollHeight;
  return div;
}

function renderDeskNote() {
  if (!noteCmdsListEl || !noteCountEl) return;
  noteCountEl.textContent = `${state.enteredCommands.length} шт.`;
  noteCmdsListEl.innerHTML = "";
  state.enteredCommands.forEach(c => {
    const btn = document.createElement("button");
    btn.type = "button";
    const isBase = BASE_NOTE_COMMANDS.includes(c.toLowerCase());
    btn.className = `note-cmd-chip ${isBase ? "base" : ""}`;
    btn.textContent = c;
    btn.addEventListener("click", () => { APPS.terminal.open(); if (cliInputEl) { cliInputEl.value = c; cliInputEl.focus(); } });
    noteCmdsListEl.appendChild(btn);
  });
}

// =========================================================================
// 5. РАМКА ВЫДЕЛЕНИЯ И КОНТЕКСТНОЕ МЕНЮ (ПКМ)
// =========================================================================
let marqueeStart = null;
desktop.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  if (e.target.closest(".os-window") || e.target.closest(".d-icon") || e.target.closest(".bg-watcher-eye")) return;
  desktopIconsEl.querySelectorAll(".d-icon").forEach(x => x.classList.remove("selected"));
  marqueeStart = { x: e.clientX, y: e.clientY };
  marqueeBox.style.left = `${e.clientX}px`; marqueeBox.style.top = `${e.clientY}px`;
  marqueeBox.style.width = "0px"; marqueeBox.style.height = "0px"; marqueeBox.style.display = "block";
});

window.addEventListener("pointermove", (e) => {
  if (!marqueeStart) return;
  const x1 = Math.min(marqueeStart.x, e.clientX), y1 = Math.min(marqueeStart.y, e.clientY);
  const w = Math.abs(e.clientX - marqueeStart.x), h = Math.abs(e.clientY - marqueeStart.y);
  marqueeBox.style.left = `${x1}px`; marqueeBox.style.top = `${y1}px`;
  marqueeBox.style.width = `${w}px`; marqueeBox.style.height = `${h}px`;
  desktopIconsEl.querySelectorAll(".d-icon").forEach(icon => {
    const r = icon.getBoundingClientRect();
    icon.classList.toggle("selected", !(r.right < x1 || r.left > x1 + w || r.bottom < y1 || r.top > y1 + h));
  });
});

window.addEventListener("pointerup", () => { if (marqueeStart) { marqueeStart = null; marqueeBox.style.display = "none"; } });

desktop.addEventListener("contextmenu", (e) => {
  if (e.target.closest(".os-window")) return;
  e.preventDefault();
  startMenu.classList.remove("open"); startBtn.classList.remove("open");
  ctxMenu.style.left = `${Math.min(e.clientX, window.innerWidth - 240)}px`;
  ctxMenu.style.top = `${Math.min(e.clientY, window.innerHeight - 250)}px`;
  ctxMenu.classList.add("open");
});

ctxMenu.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  ctxMenu.classList.remove("open");
  const act = btn.dataset.act;
  if (act === "open-terminal") APPS.terminal.open();
  if (act === "open-note") APPS.note.open();
  if (act === "cascade") cascadeWindows();
  if (act === "toggle-all") toggleMinimizeAll();
  if (act === "toggle-vhs") { state.vhs = !state.vhs; saveState(); triggerGlitch(false); }
  if (act === "sysinfo") APPS.sysinfo.open();
});

// =========================================================================
// 6. ГЛАЗА НА РАБОЧЕМ СТОЛЕ (УРОВЕНЬ 0 -> 1 ADMIN)
// =========================================================================
function spawnEyes(mode = "initial") {
  clearPageEyes();
  eyesTracking = true;
  const positions = [
    { left: "16%", top: "14%" }, { left: "36%", top: "22%" },
    { left: "20%", top: "48%" }, { left: "40%", top: "64%" },
    { left: "16%", top: "76%" }, { left: "48%", top: "10%" }
  ];
  let remaining = positions.length;

  positions.forEach(pos => {
    const el = document.createElement("div");
    el.className = "bg-watcher-eye";
    Object.assign(el.style, pos);
    el.innerHTML = `<svg viewBox="0 0 80 42" width="100%" height="100%"><ellipse cx="40" cy="21" rx="36" ry="17" fill="#090311" stroke="#e879f9" stroke-width="2.5"/><circle cx="40" cy="21" r="10" fill="#a855f7" class="iris"/><circle cx="40" cy="21" r="4.5" fill="#05020a" class="pupil"/></svg>`;
    el.addEventListener("click", () => {
      if (el.classList.contains("closing")) return;
      el.classList.add("closing");
      beep(300 + remaining * 60, 0.08, "sine");
      remaining--;
      setTimeout(() => el.remove(), 260);
      if (remaining === 0) {
        eyesTracking = false; triggerGlitch(true);
        if (mode === "initial" && state.level < 1) {
          state.level = 1; saveState(); beep(880, 0.16, "sine");
          addLine("[СИСТЕМА]: Наблюдение прервано.", "lore");
          addLine(`[ДОСТУП] Присвоен уровень <b style="color:${LEVELS[1].color}">ADMIN (1/5)</b>.`, "ok");
          showToast(`Доступ повышен: <b style="color:${LEVELS[1].color}">ADMIN (1/5)</b>`);
        } else { addLine("[СИСТЕМА]: Глаза исчезли.", "sys"); }
      }
    });
    pageStage.appendChild(el);
  });
}

function clearPageEyes() { eyesTracking = false; pageStage.innerHTML = ""; }

document.addEventListener("mousemove", (e) => {
  if (!eyesTracking) return;
  document.querySelectorAll(".bg-watcher-eye").forEach(eye => {
    const rect = eye.getBoundingClientRect(), cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const ang = Math.atan2(e.clientY - cy, e.clientX - cx), dx = Math.cos(ang) * 7, dy = Math.sin(ang) * 4;
    const iris = eye.querySelector(".iris"), pupil = eye.querySelector(".pupil");
    if (iris && pupil) { iris.setAttribute("cx", 40 + dx); iris.setAttribute("cy", 21 + dy); pupil.setAttribute("cx", 40 + dx * 1.15); pupil.setAttribute("cy", 21 + dy * 1.15); }
  });
});

// =========================================================================
// 7. ИВЕНТЫ И СКРИМЕРЫ
// =========================================================================
const SCREAMER_SVG = `
  <svg class="scare-face" viewBox="0 0 400 340" xmlns="http://www.w3.org/2000/svg">
    <path d="M90,45 C140,10 260,10 310,45 C355,110 345,250 280,315 C220,340 180,340 120,315 C55,250 45,110 90,45 Z" fill="#0d040c" stroke="#e879f9" stroke-width="4"/>
    <ellipse cx="145" cy="128" rx="44" ry="30" fill="#000" stroke="#f87171" stroke-width="3"/><ellipse cx="255" cy="128" rx="44" ry="30" fill="#000" stroke="#e879f9" stroke-width="3"/>
    <circle cx="145" cy="128" r="14" fill="#f87171"/><circle cx="255" cy="128" r="18" fill="#e879f9"/>
    <circle cx="145" cy="128" r="5" fill="#fff"/><circle cx="255" cy="128" r="5" fill="#000"/>
    <path d="M125,215 Q200,185 275,215 Q285,295 200,300 Q115,295 125,215 Z" fill="#000" stroke="#f87171" stroke-width="4"/>
    <path d="M145,212 L152,245 M175,204 L178,242 M200,202 L200,245 M225,204 L222,242 M255,212 L248,245" stroke="#fecaca" stroke-width="3"/>
  </svg>
`;

async function runEvent(name, extraArg) {
  const ev = (name || "").toLowerCase();
  if (ev === "radar") { unlockAndOpenApp("radar"); addLine("[EyeOS]: Приложение Radar.app запущено.", "ok"); return true; }
  if (ev === "cctv") { unlockAndOpenApp("cctv"); addLine("[EyeOS]: Приложение CCTV.app запущено.", "ok"); return true; }
  if (ev === "keypad") { unlockAndOpenApp("keypad"); addLine("[EyeOS]: Приложение Keypad.app запущено.", "ok"); return true; }
  if (ev === "power" || ev === "nodes") { unlockAndOpenApp("power"); addLine("[EyeOS]: Приложение Power.app запущено.", "ok"); return true; }
  if (ev === "twitch") { unlockAndOpenApp("twitch", extraArg); addLine("[EyeOS]: Приложение Twitch.app запущено.", "ok"); return true; }
  if (ev === "eyes") { spawnEyes("event"); triggerGlitch(true); addLine("[ВНИМАНИЕ]: Глаза снова открылись.", "lore"); return true; }

  if (ev === "screamer" || ev === "jumpscare") {
    scareOverlay.className = "scare-overlay active strobe"; scareOverlay.innerHTML = SCREAMER_SVG;
    triggerGlitch(true); playScreamerSound(0.75);
    await new Promise(r => setTimeout(r, 950));
    scareOverlay.className = "scare-overlay"; scareOverlay.innerHTML = "";
    addLine("[SIGNAL_LOST]: ОНО УВИДЕЛО ТЕБЯ.", "warn");
    return true;
  }
  if (ev === "blackout") {
    inputLocked = true; beep(140, 0.45, "sawtooth", 0.08);
    scareOverlay.className = "scare-overlay active";
    scareOverlay.innerHTML = `<div class="blackout-eyes" id="boEyes"><div class="eye-glow"></div><div class="eye-glow"></div></div>`;
    await new Promise(r => setTimeout(r, 700));
    const eyes = document.getElementById("boEyes"); if (eyes) eyes.classList.add("visible");
    beep(95, 0.35, "sine", 0.07); await new Promise(r => setTimeout(r, 1100));
    scareOverlay.className = "scare-overlay"; scareOverlay.innerHTML = "";
    state.theme = "crimson"; saveState(); inputLocked = false;
    if (cliInputEl) cliInputEl.focus();
    addLine("[АВАРИЙНОЕ ПИТАНИЕ]: Свет отключён.", "warn");
    return true;
  }
  if (ev === "stalker") {
    inputLocked = true; state.theme = "void"; saveState();
    addLine("[СИСТЕМА]: Внешнее подключение к клавиатуре...", "lore");
    await new Promise(r => setTimeout(r, 550));
    const ghostMsg = "я вижу тебя прямо сейчас...";
    if (cliInputEl) { cliInputEl.value = ""; for (const ch of ghostMsg) { cliInputEl.value += ch; beep(440, 0.025, "sine", 0.03); await new Promise(r => setTimeout(r, 80)); } }
    await new Promise(r => setTimeout(r, 400));
    triggerGlitch(true); playScreamerSound(0.25);
    addLine(`THEEYE@VOID:~# ${cliInputEl ? cliInputEl.value : ghostMsg}`, "intruder");
    if (cliInputEl) { cliInputEl.value = ""; cliInputEl.focus(); }
    inputLocked = false;
    return true;
  }
  if (ev === "breach") {
    inputLocked = true; addLine("[ВНИМАНИЕ] НАРУШЕНИЕ ПРОТОКОЛА ИЗОЛЯЦИИ!", "warn");
    for (let i = 3; i >= 1; i--) { beep(880, 0.14, "square", 0.06); addLine(`>>> СБОЙ ЧЕРЕЗ ${i}...`, "warn"); triggerGlitch(true); await new Promise(r => setTimeout(r, 600)); }
    await runEvent("screamer");
    state.theme = "crimson"; state.vhs = true; state.corrupt = true; saveState();
    inputLocked = false; if (cliInputEl) cliInputEl.focus();
    return true;
  }
  addLine("Ивенты: event radar, event cctv, event keypad, event power, event twitch, event eyes, event screamer, event blackout, event stalker, event breach.", "sys");
  return false;
}

// =========================================================================
// 8. ОБРАБОТЧИК КОМАНД
// =========================================================================
async function handleCommand(raw) {
  if (inputLocked) return;
  const trimmed = raw.trim().replace(/\s+/g, " ");
  if (!trimmed) return;
  cmdHistory.unshift(trimmed); historyIdx = -1;

  addLine(`${promptLabelEl ? promptLabelEl.textContent : "guest@eyeos:~$"} ${trimmed}`, "cmd");
  beep(520, 0.035);

  const parts = trimmed.split(" "), cmd = parts[0].toLowerCase(), arg = parts.slice(1).join(" ");

  if (cmd === "debug") {
    if (arg === "off" && state.debug) {
      state.debug = false; closeWindow("app-twitch"); saveState();
      addLine("[DEBUG] Режим отладки отключён.", "sys");
    } else if (checkDebugSecret(arg)) {
      state.debug = true; state.level = Math.max(state.level, 5);
      clearPageEyes(); saveState(); beep(980, 0.16, "sine");
      showToast("Активирован режим <b>DEBUG (MAX)</b>");
      addLine("[DEBUG] Скрытый режим <b>DEBUG</b> активирован. Разблокированы все приложения и функции.", "ok");
    } else {
      addLine(`Неизвестная команда «${trimmed}». Введите <b>help</b>.`, "warn");
    }
    return;
  }

  if (!arg && textToMorse(cmd) === PUZZLE_CONFIG.level2Morse) {
    if (state.level < 1 && !state.debug) {
      beep(190, 0.14, "sawtooth");
      addLine("[ACCESS DENIED] Требуется уровень допуска <b>ADMIN (1/5)</b>.", "warn");
    } else {
      state.level = Math.max(state.level, 2);
      recordValidCommand(cmd); saveState(); beep(940, 0.15, "sine"); triggerGlitch(false);
      showToast(`Доступ повышен: <b style="color:${LEVELS[2].color}">ENTITY (2/5)</b>`);
      addLine("[ПРОТОКОЛ ПРИНЯТ] Ключ подтверждён.", "lore");
      addLine(`[ДОСТУП] Присвоен уровень <b style="color:${LEVELS[2].color}">ENTITY (2/5)</b>.`, "ok");
    }
    return;
  }

  switch (cmd) {
    case "help": {
      let helpText = `<b>[КОМАНДЫ]</b>\n• <b>levels</b> — показать уровни допуска\n• <b>vhs</b> — переключить режим плёнки\n• <b>clear</b> — очистить экран\n• <b>reset</b> — сбросить прогресс`;
      if (state.debug) {
        helpText += `\n\n<b>[DEBUG]</b>\n• <b>event radar</b> | <b>event cctv</b> | <b>event keypad</b> | <b>event power</b> | <b>event twitch</b> | <b>event eyes</b>\n• <b>event screamer</b> | <b>event blackout</b> | <b>event stalker</b> | <b>event breach</b>\n• <b>theme default</b> | <b>theme crimson</b> | <b>theme void</b> | <b>theme matrix</b>\n• <b>corrupt</b> | <b>flip</b> | <b>restore</b> | <b>unlock &lt;пароль&gt;</b> | <b>debug off</b>`;
      }
      addLine(helpText, "sys");
      recordValidCommand("help");
      break;
    }
    case "levels": {
      const lines = LEVELS.map(l => `${l.id}. <b style="color:${l.color}">${l.label}</b> — ${(state.level >= l.id || state.debug) ? "✔ ОТКРЫТ" : "🔒"}`);
      if (state.debug) lines.push(`D. <b style="color:#fbbf24">DEBUG</b> — ✔ АКТИВЕН`);
      addLine(lines.join("\n"), "sys");
      recordValidCommand("levels");
      break;
    }
    case "vhs":
      state.vhs = !state.vhs; recordValidCommand("vhs"); saveState(); triggerGlitch(false);
      addLine(`[VHS]: ${state.vhs ? "ВКЛ" : "ВЫКЛ"}.`, "sys");
      break;
    case "clear":
      if (termLogEl) termLogEl.innerHTML = "";
      addLine("Экран очищен.", "sys");
      recordValidCommand("clear");
      break;
    case "reset":
      localStorage.removeItem(PUZZLE_CONFIG.storageKey);
      state = createDefaultState();
      ["app-radar", "app-cctv", "app-keypad", "app-power", "app-twitch", "app-sysinfo", "app-folder"].forEach(closeWindow);
      saveState(); APPS.note.open(); APPS.terminal.open(); spawnEyes("initial");
      addLine("[СБРОС] Прогресс сброшен.", "warn");
      break;
    case "theme": {
      if (!state.debug) { addLine(`Неизвестная команда «${trimmed}». Введите <b>help</b>.`, "warn"); break; }
      const t = arg.toLowerCase(), map = { default: "default", crimson: "crimson", fallen: "crimson", void: "void", theeye: "void", eye: "void", matrix: "matrix" };
      if (map[t]) { state.theme = map[t]; recordValidCommand(`theme ${t}`); saveState(); triggerGlitch(false); addLine(`[ТЕМА]: «${map[t]}».`, "ok"); }
      else addLine("Темы: theme default, theme crimson, theme void, theme matrix.", "sys");
      break;
    }
    case "corrupt":
      if (!state.debug) { addLine(`Неизвестная команда «${trimmed}». Введите <b>help</b>.`, "warn"); break; }
      state.corrupt = !state.corrupt; recordValidCommand("corrupt"); saveState(); triggerGlitch(true);
      addLine(`[ИСКАЖЕНИЕ]: ${state.corrupt ? "ВКЛ" : "ВЫКЛ"}.`, "warn");
      break;
    case "flip":
      if (!state.debug) { addLine(`Неизвестная команда «${trimmed}». Введите <b>help</b>.`, "warn"); break; }
      state.flipped = !state.flipped; recordValidCommand("flip"); saveState(); triggerGlitch(true);
      addLine(`[ПЕРЕВОРОТ]: ${state.flipped ? "ВКЛ" : "ВЫКЛ"}.`, "warn");
      break;
    case "restore":
      if (!state.debug) { addLine(`Неизвестная команда «${trimmed}». Введите <b>help</b>.`, "warn"); break; }
      state.theme = "default"; state.vhs = false; state.corrupt = false; state.flipped = false;
      recordValidCommand("restore"); saveState();
      ["app-radar", "app-cctv", "app-keypad", "app-power", "app-twitch", "app-sysinfo", "app-folder"].forEach(closeWindow);
      if (state.level >= 1 || state.debug) clearPageEyes();
      addLine("[ВОССТАНОВЛЕНИЕ]: Вид и приложения сброшены.", "ok");
      break;
    case "event": {
      if (!state.debug) { addLine(`Неизвестная команда «${trimmed}». Введите <b>help</b>.`, "warn"); break; }
      const evParts = arg.split(" "), didRun = await runEvent(evParts[0], evParts.slice(1).join(" "));
      if (didRun) recordValidCommand(`event ${arg.toLowerCase()}`);
      break;
    }
    case "unlock": {
      if (!state.debug) { addLine(`Неизвестная команда «${trimmed}». Введите <b>help</b>.`, "warn"); break; }
      if (!arg) { addLine("Использование: unlock <пароль>", "sys"); break; }
      const match = PUZZLE_CONFIG.levelHashes.find(item => item.hash === sha256(arg));
      if (match) {
        state.level = Math.max(state.level, match.level); recordValidCommand(trimmed); saveState();
        const lvlObj = LEVELS[state.level]; beep(880, 0.14, "sine");
        addLine(`[УСПЕХ] Уровень доступа: <b style="color:${lvlObj.color}">${lvlObj.label} (${lvlObj.id}/5)</b>.`, "ok");
      } else { triggerGlitch(true); beep(180, 0.18, "sawtooth"); addLine("[ОШИБКА] Неверный пароль.", "warn"); }
      break;
    }
    default:
      addLine(`Неизвестная команда «${trimmed}». Введите <b>help</b>.`, "warn");
  }
}

// =========================================================================
// 9. BOOT SEQUENCE И ГЛОБАЛЬНЫЕ СЛУШАТЕЛИ
// =========================================================================
const bootOverlay = document.getElementById("bootOverlay"), bootLinesEl = document.getElementById("bootLines"), bootBar = document.getElementById("bootBar"), bootPct = document.getElementById("bootPct");
let bootTimers = [], bootDone = false;

function finishBoot() {
  if (bootDone) return;
  bootDone = true; bootTimers.forEach(clearTimeout);
  bootOverlay.classList.add("hidden");
  if (state.level === 0 && !state.debug) spawnEyes("initial");
  if (cliInputEl) cliInputEl.focus();
}

function startBoot() {
  const steps = [
    { t: "EyeOS v2.0 // KERNEL INITIALIZATION", cls: "sys", pct: 24, delay: 160 },
    { t: "[OK] Инициализация оконного менеджера и папок...", cls: "", pct: 54, delay: 480 },
    { t: "[WARN] Обнаружены наблюдатели по периметру рабочего стола", cls: "warn", pct: 82, delay: 880 },
    { t: "[OK] Система готова к работе.", cls: "sys", pct: 100, delay: 1300 }
  ];
  steps.forEach((s, idx) => {
    bootTimers.push(setTimeout(() => {
      const d = document.createElement("div"); d.className = `boot-line ${s.cls}`; d.textContent = s.t;
      bootLinesEl.appendChild(d); bootBar.style.width = `${s.pct}%`; bootPct.textContent = `${s.pct}%`;
      if (idx === 2) { document.body.classList.add("glitch-fx"); setTimeout(() => document.body.classList.remove("glitch-fx"), 250); }
    }, s.delay));
  });
  bootTimers.push(setTimeout(finishBoot, 1750));
}

document.getElementById("skipBoot").addEventListener("click", finishBoot);
document.addEventListener("keydown", (e) => {
  if (!bootDone && (e.key === "Escape" || e.key === "Enter")) finishBoot();
  if (e.key === "Escape") { startMenu.classList.remove("open"); startBtn.classList.remove("open"); ctxMenu.classList.remove("open"); }
  if (e.altKey && e.code === "KeyD") { e.preventDefault(); toggleMinimizeAll(); }
});

vhsBtn.addEventListener("click", () => { state.vhs = !state.vhs; saveState(); triggerGlitch(false); });
soundBtn.addEventListener("click", () => { soundOn = !soundOn; soundBtn.textContent = soundOn ? "ЗВУК: ON" : "ЗВУК: OFF"; if (soundOn) beep(700, 0.05); });

document.getElementById("showDesktopBtn").addEventListener("click", toggleMinimizeAll);
document.getElementById("smToggleAll").addEventListener("click", () => { startMenu.classList.remove("open"); startBtn.classList.remove("open"); toggleMinimizeAll(); });
document.getElementById("smCascade").addEventListener("click", () => { startMenu.classList.remove("open"); startBtn.classList.remove("open"); cascadeWindows(); });
document.getElementById("smSysInfo").addEventListener("click", () => { startMenu.classList.remove("open"); startBtn.classList.remove("open"); APPS.sysinfo.open(); });

startBtn.addEventListener("click", (e) => {
  e.stopPropagation(); ctxMenu.classList.remove("open");
  startMenu.classList.toggle("open"); startBtn.classList.toggle("open", startMenu.classList.contains("open"));
});

document.addEventListener("click", (e) => {
  if (!e.target.closest("#startMenu") && !e.target.closest("#startBtn")) { startMenu.classList.remove("open"); startBtn.classList.remove("open"); }
  if (!e.target.closest("#ctxMenu")) ctxMenu.classList.remove("open");
});

APPS.note.open();
APPS.terminal.open();
saveState();
startBoot();