/*
 * 小雞好朋友：所有遊戲共用的主角「咕咕小雞」和星星存錢筒。
 *
 * 每個遊戲用 <script src="/buddy.js"></script> 載入，然後：
 *   Buddy.add(n)            得到 n 顆星星（小雞會從左下角跳出來加油）
 *   <span data-buddy></span>  放在首頁，會變成「小雞頭像 + 星星數」的按鈕，點了到小雞的家
 * 小雞的家（/house/）用 Buddy.buy / Buddy.wear 買東西、換裝。
 *
 * 資料存在這個網站的 localStorage（key：buddy-v1），所有遊戲都讀得到。
 * 第一次載入時，會把各遊戲原本的星星和完成的作品換算進來。
 */
(function () {
  "use strict";
  const KEY = "buddy-v1", L = "#3a2e2a";

  /* ===== 小雞的樣子（viewBox 200×200） ===== */
  const star = (cx, cy, r, fill) => {
    let p = "";
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
      p += `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)} `;
    }
    return `<polygon points="${p}" fill="${fill}" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>`;
  };
  const heart = (cx, cy, s, fill) =>
    `<path d="M${cx} ${cy + s * 0.6} C${cx - s * 1.2} ${cy - s * 0.2} ${cx - s * 0.6} ${cy - s * 1.1} ${cx} ${cy - s * 0.35} C${cx + s * 0.6} ${cy - s * 1.1} ${cx + s * 1.2} ${cy - s * 0.2} ${cx} ${cy + s * 0.6} Z" fill="${fill}" stroke="${L}" stroke-width="4" stroke-linejoin="round"/>`;
  const sw = `stroke="${L}" stroke-width="4" stroke-linejoin="round"`;

  const CHICK = {
    back: "",
    body:
      `<path d="M80 180 l-9 12 h11 l5-7 5 7 h11 l-9-12z M120 180 l-9 12 h11 l5-7 5 7 h11 l-9-12z" fill="#ff9f1c" ${sw}/>` +
      `<path d="M92 60 q-6 -20 8 -22 q-2 10 4 12 q6 -16 18 -9 q-12 4 -12 20z" fill="#ffd93d" ${sw}/>` +
      `<ellipse cx="100" cy="120" rx="68" ry="64" fill="#ffd93d" stroke="${L}" stroke-width="5"/>` +
      `<path d="M36 120 q-18 10 -8 30 q16 -2 20 -18z" fill="#ffc21a" ${sw}/><path d="M164 120 q18 10 8 30 q-16 -2 -20 -18z" fill="#ffc21a" ${sw}/>` +
      `<circle cx="64" cy="130" r="10" fill="#ffb3a0"/><circle cx="136" cy="130" r="10" fill="#ffb3a0"/>` +
      `<g class="bd-eyes"><ellipse cx="78" cy="108" rx="7.5" ry="9.5" fill="${L}"/><ellipse cx="122" cy="108" rx="7.5" ry="9.5" fill="${L}"/>` +
      `<circle cx="81" cy="104" r="3" fill="#fff"/><circle cx="125" cy="104" r="3" fill="#fff"/></g>` +
      `<path d="M89 122 h22 l-11 13 z" fill="#ff9f1c" ${sw}/>`,
  };

  /* 可以買的東西：cat = hat / glasses / neck / room */
  const ITEMS = [
    { id: "party", cat: "hat", name: "派對帽", price: 3,
      svg: `<path d="M100 4 L74 62 Q100 70 126 62 Z" fill="#a066e8" ${sw}/><path d="M88 32 H112 M82 47 H118" stroke="#ffd93d" stroke-width="6"/><circle cx="100" cy="7" r="9" fill="#ff4d4d" stroke="${L}" stroke-width="3"/>` },
    { id: "bow", cat: "hat", name: "蝴蝶結", price: 3,
      svg: `<path d="M100 58 L68 38 L70 78 Z M100 58 L132 38 L130 78 Z" fill="#ff8fb8" ${sw}/><circle cx="100" cy="58" r="10" fill="#ff4d6d" stroke="${L}" stroke-width="3"/>` },
    { id: "flowers", cat: "hat", name: "花圈", price: 5,
      svg: [[60, 78], [76, 64], [100, 57], [124, 64], [140, 78]].map(([x, y], i) =>
        `<g transform="translate(${x} ${y})"><circle r="10" fill="${["#ff8fb8", "#ffd93d", "#ff4d4d", "#a066e8", "#5ad1f5"][i]}" stroke="${L}" stroke-width="2.5"/><circle r="4" fill="#fff"/></g>`).join("") },
    { id: "straw", cat: "hat", name: "草帽", price: 6,
      svg: `<path d="M70 62 Q70 22 100 22 Q130 22 130 62 Z" fill="#f0d27c" ${sw}/><path d="M71 51 H129" stroke="#ff4d4d" stroke-width="8"/><ellipse cx="100" cy="62" rx="62" ry="13" fill="#e8c36a" ${sw}/>` },
    { id: "chef", cat: "hat", name: "廚師帽", price: 8,
      svg: `<path d="M72 46 C54 42 56 14 78 16 C80 0 102 -2 108 12 C118 0 142 6 136 26 C152 30 146 48 128 46 Z" fill="#fff" ${sw}/><rect x="72" y="42" width="56" height="22" rx="6" fill="#fff" ${sw}/>` },
    { id: "bunny", cat: "hat", name: "兔耳朵", price: 10,
      svg: `<ellipse cx="78" cy="30" rx="13" ry="34" fill="#fff" ${sw} transform="rotate(-12 78 30)"/><ellipse cx="78" cy="33" rx="6" ry="24" fill="#ff8fb8" transform="rotate(-12 78 33)"/>` +
           `<ellipse cx="122" cy="30" rx="13" ry="34" fill="#fff" ${sw} transform="rotate(12 122 30)"/><ellipse cx="122" cy="33" rx="6" ry="24" fill="#ff8fb8" transform="rotate(12 122 33)"/>` },
    { id: "crown", cat: "hat", name: "皇冠", price: 12,
      svg: `<path d="M66 64 L60 22 L82 44 L100 14 L118 44 L140 22 L134 64 Z" fill="#ffd93d" ${sw}/><circle cx="100" cy="50" r="7" fill="#ff4d4d" stroke="${L}" stroke-width="2.5"/><circle cx="79" cy="55" r="4.5" fill="#3a7bff"/><circle cx="121" cy="55" r="4.5" fill="#2bb673"/>` },
    { id: "wizard", cat: "hat", name: "魔法帽", price: 15,
      svg: `<path d="M68 60 L110 -6 L132 60 Z" fill="#7b5be0" ${sw}/>${star(100, 32, 8, "#ffd93d")}${star(118, 48, 6, "#ffd93d")}<ellipse cx="100" cy="62" rx="56" ry="10" fill="#5b3fb5" ${sw}/>` },

    { id: "round", cat: "glasses", name: "圓眼鏡", price: 4,
      svg: `<circle cx="78" cy="108" r="17" fill="#fff" fill-opacity=".25" ${sw}/><circle cx="122" cy="108" r="17" fill="#fff" fill-opacity=".25" ${sw}/><path d="M95 105 Q100 99 105 105" fill="none" ${sw}/>` },
    { id: "sun", cat: "glasses", name: "墨鏡", price: 6,
      svg: `<rect x="56" y="95" width="40" height="27" rx="11" fill="#2b2b33" ${sw}/><rect x="104" y="95" width="40" height="27" rx="11" fill="#2b2b33" ${sw}/><path d="M96 103 H104" ${sw}/><path d="M64 101 l9 0 M112 101 l9 0" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>` },
    { id: "hearts", cat: "glasses", name: "愛心眼鏡", price: 8,
      svg: `${heart(78, 110, 19, "#ff4d6d")}${heart(122, 110, 19, "#ff4d6d")}<path d="M96 104 H104" ${sw}/>` },
    { id: "stars", cat: "glasses", name: "星星眼鏡", price: 10,
      svg: `${star(78, 108, 22, "#ffd93d")}${star(122, 108, 22, "#ffd93d")}<path d="M97 104 H103" ${sw}/>` },

    { id: "bowtie", cat: "neck", name: "領結", price: 3,
      svg: `<path d="M100 152 L76 140 L76 164 Z M100 152 L124 140 L124 164 Z" fill="#ff4d4d" ${sw}/><circle cx="100" cy="152" r="7" fill="#ff4d4d" stroke="${L}" stroke-width="3"/>` },
    { id: "scarf", cat: "neck", name: "圍巾", price: 5,
      svg: `<path d="M42 140 Q100 168 158 140 L160 157 Q100 184 40 157 Z" fill="#3a7bff" ${sw}/><path d="M126 158 L134 194 L116 194 L112 162 Z" fill="#3a7bff" ${sw}/><path d="M66 150 L68 166 M100 156 L100 172 M134 150 L132 166" stroke="#fff" stroke-width="4"/>` },
    { id: "necklace", cat: "neck", name: "項鍊", price: 7,
      svg: (() => {
        let s = "";
        for (let i = 0; i <= 8; i++) {
          const t = i / 8, x = (1 - t) * (1 - t) * 62 + 2 * (1 - t) * t * 100 + t * t * 138, y = (1 - t) * (1 - t) * 142 + 2 * (1 - t) * t * 172 + t * t * 142;
          s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.5" fill="${i % 2 ? "#ff8fb8" : "#fff"}" stroke="${L}" stroke-width="2"/>`;
        }
        return s + heart(100, 166, 10, "#ff4d4d");
      })() },
    { id: "cape", cat: "neck", name: "披風", price: 12,
      back: `<path d="M46 118 Q14 192 36 198 L164 198 Q186 192 154 118 Z" fill="#ff4d4d" ${sw}/>`,
      svg: `<path d="M58 146 Q100 166 142 146" fill="none" stroke="#ffd93d" stroke-width="8" stroke-linecap="round"/>${star(100, 160, 9, "#ffd93d")}` },

    { id: "garden", cat: "room", name: "花園", price: 0 },
    { id: "beach", cat: "room", name: "海邊", price: 5 },
    { id: "night", cat: "room", name: "星空", price: 8 },
    { id: "candy", cat: "room", name: "糖果屋", price: 10 },
    { id: "space", cat: "room", name: "太空", price: 15 },
  ];
  const CATS = [
    { id: "hat", name: "帽子" }, { id: "glasses", name: "眼鏡" }, { id: "neck", name: "脖子" }, { id: "room", name: "房間" },
  ];
  const byId = id => ITEMS.find(i => i.id === id);

  /* 房間背景（viewBox 400×260） */
  function roomSvg(id) {
    const ground = (c, d = "M0 200 Q200 170 400 200 V260 H0 Z") => `<path d="${d}" fill="${c}"/>`;
    switch (id) {
      case "beach":
        return `<rect width="400" height="260" fill="#bfe6ff"/><circle cx="330" cy="50" r="26" fill="#ffd93d"/><rect y="140" width="400" height="60" fill="#3a7bff"/>` +
          `<path d="M20 160 q20 -10 40 0 t40 0 M220 170 q20 -10 40 0 t40 0" stroke="#fff" stroke-width="4" fill="none" opacity=".6"/>` + ground("#ffd3b0") +
          `<path d="M60 230 C56 190 62 160 76 130" stroke="#a8693a" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M76 130 q-30 -14 -50 4 M76 130 q30 -16 50 2 M76 130 q-14 22 -12 40 M76 130 q18 18 20 38" stroke="#2bb673" stroke-width="10" fill="none" stroke-linecap="round"/>`;
      case "night":
        return `<rect width="400" height="260" fill="#1f2d5c"/><path d="M320 30 A34 34 0 1 0 352 80 A26 26 0 1 1 320 30 Z" fill="#ffd93d"/>` +
          [[40, 40], [110, 70], [180, 30], [250, 80], [60, 110], [210, 120]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join("") + ground("#2b6e4a");
      case "candy":
        return `<rect width="400" height="260" fill="#ffe1ee"/>` +
          [[50, 60], [330, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="26" fill="#ff8fb8"/><path d="M${x - 14} ${y} a14 14 0 0 1 28 0 a9 9 0 0 1 -18 0" stroke="#fff" stroke-width="5" fill="none"/><path d="M${x} ${y + 26} V200" stroke="#fff" stroke-width="6"/>`).join("") +
          `<path d="M150 40 q20 -20 40 0 q20 -20 40 0 q10 20 -10 24 h-60 q-20 -4 -10 -24z" fill="#fff"/>` + ground("#ffc2d9") +
          [[90, 230], [300, 225]].map(([x, y]) => `<rect x="${x - 6}" y="${y - 60}" width="12" height="60" fill="#fff"/><path d="M${x - 6} ${y - 50} l12 -8 M${x - 6} ${y - 30} l12 -8 M${x - 6} ${y - 10} l12 -8" stroke="#ff4d4d" stroke-width="5"/>`).join("");
      case "space":
        return `<rect width="400" height="260" fill="#151a35"/>` +
          [[30, 30], [90, 80], [150, 20], [220, 60], [290, 30], [370, 90], [60, 150], [340, 160]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#fff"/>`).join("") +
          `<circle cx="320" cy="70" r="30" fill="#ff9f1c"/><ellipse cx="320" cy="70" rx="48" ry="10" fill="none" stroke="#ffd93d" stroke-width="5"/><circle cx="70" cy="70" r="16" fill="#5ad1f5"/>` +
          ground("#6b5bb5", "M0 205 Q200 185 400 205 V260 H0 Z") + `<circle cx="120" cy="225" r="8" fill="#5a4aa0"/><circle cx="300" cy="230" r="11" fill="#5a4aa0"/>`;
      default:
        return `<rect width="400" height="260" fill="#bfe6ff"/><circle cx="335" cy="50" r="26" fill="#ffd93d"/>` +
          `<path d="M70 50 a14 14 0 0 1 26 -6 a18 18 0 0 1 32 4 a12 12 0 0 1 4 20 h-58 a10 10 0 0 1 -4 -18z" fill="#fff"/>` + ground("#a3e048") +
          [[60, 225], [340, 228]].map(([x, y]) => `<path d="M${x} ${y} V${y - 30}" stroke="#2bb673" stroke-width="5"/><circle cx="${x}" cy="${y - 36}" r="10" fill="#ff8fb8"/><circle cx="${x}" cy="${y - 36}" r="4" fill="#ffd93d"/>`).join("");
    }
  }

  /* 小雞（穿上 outfit），回傳 <svg> 字串 */
  function chickSvg(outfit, cls = "") {
    const o = outfit || state.wear;
    const items = ["neck", "glasses", "hat"].map(c => byId(o[c])).filter(Boolean);
    const back = items.map(i => i.back || "").join("");
    return `<svg class="${cls}" viewBox="-10 -12 220 216" aria-hidden="true">${back}${CHICK.body}${items.map(i => i.svg).join("")}</svg>`;
  }

  /* ===== 存檔 ===== */
  function read(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  let state = Object.assign({ stars: 0, earned: 0, own: ["garden"], wear: { hat: null, glasses: null, neck: null, room: "garden" }, imported: false }, read(KEY) || {});
  state.wear = Object.assign({ hat: null, glasses: null, neck: null, room: "garden" }, state.wear || {});
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 存不了也能玩 */ } }
  /* 第一次：把各遊戲原本的星星、完成的作品換算進來 */
  if (!state.imported) {
    let n = 0;
    for (const k of ["numbers-v1", "supermarket-v1", "goldfish-v1"]) { const s = read(k); if (s && s.stars > 0) n += s.stars | 0; }
    const painter = read("little-painter-v1");
    if (painter && painter.animals) n += Object.values(painter.animals).filter(a => a && a.done).length * 3;
    const puzzle = read("puzzle-v1");
    if (puzzle && puzzle.done) n += Object.values(puzzle.done).reduce((s, a) => s + (Array.isArray(a) ? a.length : 0), 0) * 2;
    state.stars += n;
    state.earned += n;
    state.imported = true;
    save();
  }

  /* ===== 樣式 ===== */
  const css = `
  .bd-chip { display: inline-flex; align-items: center; gap: 8px; height: 52px; padding: 0 16px 0 6px; border-radius: 999px; background: #fff;
    color: ${L}; text-decoration: none; font: 800 22px/1 "Arial Rounded MT Bold", "PingFang TC", system-ui, sans-serif; box-shadow: 0 4px 0 #ffe3b8;
    -webkit-tap-highlight-color: transparent; transition: transform .08s; }
  .bd-chip:active { transform: translateY(3px); }
  .bd-chip .bd-head { width: 44px; height: 44px; }
  .bd-chip .bd-star { width: 26px; height: 26px; }
  .bd-chip b { font-size: 16px; font-family: "PingFang TC", "Noto Sans TC", system-ui, sans-serif; color: #8a7768; }
  .bd-toast { position: fixed; z-index: 60; left: max(12px, env(safe-area-inset-left)); bottom: max(12px, env(safe-area-inset-bottom));
    display: flex; align-items: flex-end; gap: 6px; pointer-events: none; transform: translateY(140%); transition: transform .45s cubic-bezier(.2, 1.4, .4, 1); }
  .bd-toast.show { transform: translateY(0); }
  .bd-toast .bd-chick { width: 110px; height: 110px; }
  .bd-toast.show .bd-chick { animation: bd-jump .5s ease-out 2; }
  .bd-toast .bd-bubble { margin-bottom: 64px; background: #fff; border-radius: 20px; padding: 8px 14px; box-shadow: 0 6px 18px rgba(140, 80, 20, .25);
    font: 800 26px/1.1 "Arial Rounded MT Bold", "PingFang TC", system-ui, sans-serif; color: ${L}; white-space: nowrap; display: flex; align-items: center; gap: 6px; }
  .bd-toast .bd-bubble small { font-size: 16px; color: #8a7768; font-family: "PingFang TC", system-ui, sans-serif; }
  .bd-toast .bd-star { width: 28px; height: 28px; }
  @keyframes bd-jump { 40% { transform: translateY(-22px) rotate(-6deg); } }
  @keyframes bd-blink { 0%, 92%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
  .bd-eyes { transform-box: fill-box; transform-origin: center; animation: bd-blink 4s infinite; }
  @media (prefers-reduced-motion: reduce) { .bd-toast, .bd-toast .bd-chick, .bd-eyes { animation: none !important; transition: none !important; } }`;
  function injectCss() {
    if (document.getElementById("bd-css")) return;
    const st = document.createElement("style");
    st.id = "bd-css";
    st.textContent = css;
    document.head.appendChild(st);
  }
  const STAR = `<svg class="bd-star" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6l12.6 27.4 29.9 3.3-22.3 20.2 6.3 29.4L50 71.6 23.5 86.3l6.3-29.4L7.5 36.7l29.9-3.3z" fill="#ffd93d" stroke="#ffa62b" stroke-width="6" stroke-linejoin="round"/></svg>`;

  /* 首頁的「小雞 + 星星」按鈕 */
  function renderChips() {
    document.querySelectorAll("[data-buddy]").forEach(el => {
      el.innerHTML = `<a class="bd-chip" href="/house/" aria-label="小雞的家，有 ${state.stars} 顆星星">${chickSvg(null, "bd-head")}${STAR}<span>${state.stars}</span><b>小雞的家</b></a>`;
    });
  }

  /* 小雞叫一聲 */
  let ac = null;
  function chirp() {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      let t = ac.currentTime + 0.02;
      for (const [f0, f1, d] of [[2400, 3400, 0.07], [2500, 3600, 0.09]]) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
        t += d + 0.05;
      }
    } catch (e) { /* 沒有聲音也沒關係 */ }
  }

  /* 得到星星：小雞從左下角跳出來 */
  let toastEl = null, toastTimer = 0, pending = 0;
  function showToast(n) {
    injectCss();
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "bd-toast";
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    pending = toastEl.classList.contains("show") ? pending + n : n;
    toastEl.innerHTML = `${chickSvg(null, "bd-chick")}<div class="bd-bubble">+${pending} ${STAR}<small>共 ${state.stars}</small></div>`;
    void toastEl.offsetWidth;
    toastEl.classList.add("show");
    chirp();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.classList.remove("show"); pending = 0; }, 2400);
  }

  const Buddy = {
    ITEMS, CATS, byId, roomSvg, chickSvg, chirp, STAR,
    get stars() { return state.stars; },
    state: () => state,
    add(n) {
      n = Math.max(0, Math.round(n || 0));
      if (!n) return;
      state.stars += n;
      state.earned += n;
      save();
      renderChips();
      if (document.body) showToast(n);
    },
    /* 買：回傳 { ok, need } */
    buy(id) {
      const it = byId(id);
      if (!it || state.own.includes(id)) return { ok: true, need: 0 };
      if (state.stars < it.price) return { ok: false, need: it.price - state.stars };
      state.stars -= it.price;
      state.own.push(id);
      save();
      renderChips();
      return { ok: true, need: 0 };
    },
    /* 穿上／脫下（房間只能換，不能脫） */
    wear(id) {
      const it = byId(id);
      if (!it || !state.own.includes(id)) return;
      if (it.cat === "room") state.wear.room = id;
      else state.wear[it.cat] = state.wear[it.cat] === id ? null : id;
      save();
      renderChips();
    },
    renderChips,
  };
  window.Buddy = Buddy;

  function init() { injectCss(); renderChips(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  // 從別的分頁（例如小雞的家）回來時更新星星數
  addEventListener("pageshow", () => { const s = read(KEY); if (s) { state = Object.assign(state, s); renderChips(); } });
  addEventListener("storage", e => { if (e.key === KEY && e.newValue) { try { state = Object.assign(state, JSON.parse(e.newValue)); renderChips(); } catch (err) { /* 忽略 */ } } });
})();
