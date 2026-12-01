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

    /* 裝飾：畫在原點（底部中央），放在房間（400×260）裡的 def 位置；under 是地上鋪的東西，畫在最下面 */
    { id: "pot", cat: "deco", name: "花盆", price: 3, def: [62, 242],
      svg: `<path d="M0 -30 V-62 M0 -42 L-15 -56 M0 -46 L15 -60" stroke="#2bb673" stroke-width="4" stroke-linecap="round"/>` +
           [[-15, -58, "#ff8fb8"], [15, -62, "#ffd93d"], [0, -66, "#ff4d4d"]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="8" fill="${c}" stroke="${L}" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join("") +
           `<path d="M-17 0 L-21 -26 H21 L17 0Z" fill="#e07a4a" ${sw}/><rect x="-25" y="-33" width="50" height="9" rx="3" fill="#c9653a" ${sw}/>` },
    { id: "balloons", cat: "deco", name: "氣球", price: 3, def: [345, 236],
      svg: `<path d="M0 0 L-18 -56 M0 0 L0 -74 M0 0 L18 -58" stroke="${L}" stroke-width="2"/>` +
           [[-18, -70, "#ff4d4d"], [0, -90, "#ffd93d"], [18, -72, "#3a7bff"]].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="16" fill="${c}" stroke="${L}" stroke-width="3"/><ellipse cx="${x - 4}" cy="${y - 6}" rx="3" ry="5" fill="#fff" opacity=".6"/>`).join("") },
    { id: "ball", cat: "deco", name: "海灘球", price: 3, def: [135, 250],
      svg: `<circle cx="0" cy="-15" r="15" fill="#fff" ${sw}/><path d="M0 -30 A15 15 0 0 1 13 -22 L0 -15Z" fill="#ff4d4d"/><path d="M15 -12 A15 15 0 0 1 4 0 L0 -15Z" fill="#3a7bff"/><path d="M-9 -2 A15 15 0 0 1 -15 -18 L0 -15Z" fill="#ffd93d"/><circle cx="0" cy="-15" r="15" fill="none" stroke="${L}" stroke-width="3"/>` },
    { id: "mat", cat: "deco", name: "野餐墊", price: 4, def: [200, 252], under: true,
      svg: `<ellipse cx="0" cy="-8" rx="72" ry="16" fill="#ff8fb8" ${sw}/><path d="M-48 -18 L-38 3 M-24 -22 L-16 6 M0 -24 V7 M24 -22 L16 6 M48 -18 L38 3 M-66 -8 H66" stroke="#fff" stroke-width="4" opacity=".75"/>` },
    { id: "teddy", cat: "deco", name: "玩具熊", price: 5, def: [272, 248],
      svg: `<ellipse cx="-16" cy="-24" rx="7" ry="10" fill="#c98f52" ${sw}/><ellipse cx="16" cy="-24" rx="7" ry="10" fill="#c98f52" ${sw}/><ellipse cx="0" cy="-20" rx="18" ry="20" fill="#c98f52" ${sw}/>` +
           `<circle cx="-12" cy="-62" r="7" fill="#c98f52" ${sw}/><circle cx="12" cy="-62" r="7" fill="#c98f52" ${sw}/><circle cx="0" cy="-50" r="16" fill="#c98f52" ${sw}/><ellipse cx="0" cy="-45" rx="7" ry="5" fill="#ffe0bd"/>` +
           `<circle cx="-6" cy="-53" r="2.5" fill="${L}"/><circle cx="6" cy="-53" r="2.5" fill="${L}"/><circle cx="0" cy="-46" r="2.5" fill="${L}"/><path d="M-8 -34 h16" stroke="#ff4d4d" stroke-width="5" stroke-linecap="round"/>` },
    { id: "lights", cat: "deco", name: "彩色燈串", price: 6, def: [200, 34],
      svg: `<path d="M-95 -8 Q0 24 95 -8" stroke="${L}" stroke-width="2.5" fill="none"/>` +
           [...Array(9).keys()].map(i => { const t = i / 8, x = -95 + 190 * t, y = -8 + 2 * (1 - t) * t * 32 + 4; return `<ellipse cx="${x.toFixed(1)}" cy="${(y + 6).toFixed(1)}" rx="5" ry="7" fill="${["#ff4d4d", "#ffd93d", "#2bb673", "#3a7bff", "#a066e8"][i % 5]}" stroke="${L}" stroke-width="2"/>`; }).join("") },
    { id: "shelf", cat: "deco", name: "書架", price: 8, def: [40, 240],
      svg: `<rect x="-30" y="-84" width="60" height="84" rx="4" fill="#c98f52" ${sw}/><path d="M-30 -56 H30 M-30 -28 H30" stroke="${L}" stroke-width="4"/>` +
           // 書：[x, 寬, 高, 顏色, 第幾層]，站在層板上
           [[-24, 8, 22, "#ff4d4d", 0], [-14, 9, 20, "#3a7bff", 0], [-3, 7, 23, "#ffd93d", 0], [6, 10, 18, "#2bb673", 0],
            [-24, 10, 22, "#a066e8", 1], [-12, 8, 19, "#ff9f1c", 1], [-2, 9, 22, "#5ad1f5", 1], [9, 9, 17, "#ff8fb8", 1]]
             .map(([x, w, h, c, s]) => `<rect x="${x}" y="${(s ? -28 : -56) - h}" width="${w}" height="${h}" fill="${c}" stroke="${L}" stroke-width="2"/>`).join("") },
    { id: "bed", cat: "deco", name: "小床", price: 10, def: [322, 250],
      svg: `<rect x="-56" y="-62" width="14" height="62" rx="4" fill="#c98f52" ${sw}/><rect x="-50" y="-32" width="104" height="26" rx="6" fill="#c98f52" ${sw}/><rect x="-46" y="-6" width="8" height="6" fill="#a8693a"/><rect x="42" y="-6" width="8" height="6" fill="#a8693a"/>` +
           `<ellipse cx="-28" cy="-38" rx="16" ry="9" fill="#fff" ${sw}/><path d="M-14 -46 H50 Q56 -46 56 -38 V-30 H-14Z" fill="#5ad1f5" ${sw}/><path d="M4 -46 V-30 M24 -46 V-30 M44 -46 V-30" stroke="#fff" stroke-width="3" opacity=".7"/>` },
    { id: "tank", cat: "deco", name: "魚缸", price: 10, def: [96, 246],
      svg: `<rect x="-34" y="-30" width="68" height="30" rx="4" fill="#c98f52" ${sw}/><rect x="-38" y="-84" width="76" height="54" rx="6" fill="#a8ddff" ${sw}/><rect x="-38" y="-84" width="76" height="12" fill="#fff" opacity=".5"/>` +
           `<g transform="translate(-8 -56)"><path d="M10 0 22 -8v16z" fill="#ff7a3c" stroke="${L}" stroke-width="2"/><ellipse rx="12" ry="8" fill="#ff5a3c" stroke="${L}" stroke-width="2"/><circle cx="-5" cy="-2" r="2" fill="${L}"/></g>` +
           `<g transform="translate(14 -42) scale(-.8 .8)"><path d="M10 0 22 -8v16z" fill="#ffb21a" stroke="${L}" stroke-width="2"/><ellipse rx="12" ry="8" fill="#ffcf3a" stroke="${L}" stroke-width="2"/><circle cx="-5" cy="-2" r="2" fill="${L}"/></g>` +
           `<circle cx="20" cy="-70" r="3" fill="#fff"/><circle cx="24" cy="-62" r="2" fill="#fff"/><path d="M-28 -32 q4 -10 0 -16 M-20 -32 q4 -8 0 -12" stroke="#2bb673" stroke-width="3" fill="none"/>` },
    { id: "tent", cat: "deco", name: "帳篷", price: 12, def: [330, 246],
      svg: `<path d="M-50 0 L0 -84 L50 0Z" fill="#ff9f1c" ${sw}/><path d="M-25 -42 L0 -84 L25 -42" fill="none" stroke="#fff" stroke-width="5" opacity=".6"/><path d="M-16 0 L0 -40 L16 0Z" fill="#a8693a" ${sw}/>` +
           `<path d="M0 -84 V-104" stroke="${L}" stroke-width="3"/><path d="M0 -104 L18 -98 L0 -92Z" fill="#ff4d4d" ${sw}/>` },
    { id: "slide", cat: "deco", name: "溜滑梯", price: 12, def: [62, 248],
      svg: `<path d="M-42 0 V-82 M-26 0 V-82" stroke="${L}" stroke-width="4"/><path d="M-42 -16 H-26 M-42 -34 H-26 M-42 -52 H-26 M-42 -70 H-26" stroke="${L}" stroke-width="3"/>` +
           `<rect x="-46" y="-90" width="34" height="9" rx="3" fill="#3a7bff" ${sw}/><path d="M-14 -88 Q14 -78 34 0 L48 0 Q26 -86 -14 -100Z" fill="#ff4d4d" ${sw}/>` },
    { id: "castle", cat: "deco", name: "城堡", price: 15, def: [330, 250],
      svg: `<rect x="-42" y="-58" width="84" height="58" fill="#ffd6e7" ${sw}/><rect x="-58" y="-82" width="24" height="82" fill="#ffc2d9" ${sw}/><rect x="34" y="-82" width="24" height="82" fill="#ffc2d9" ${sw}/>` +
           `<path d="M-58 -82 v-8 h6 v8 h6 v-8 h6 v8 h6 v-8 M34 -82 v-8 h6 v8 h6 v-8 h6 v8 h6 v-8" fill="none" stroke="${L}" stroke-width="3"/>` +
           `<path d="M-12 0 V-24 A12 12 0 0 1 12 -24 V0Z" fill="#a8693a" ${sw}/><circle cx="-46" cy="-56" r="5" fill="#bfe6ff" stroke="${L}" stroke-width="2"/><circle cx="46" cy="-56" r="5" fill="#bfe6ff" stroke="${L}" stroke-width="2"/>` +
           `<path d="M-46 -90 V-106 M46 -90 V-106" stroke="${L}" stroke-width="3"/><path d="M-46 -106 l14 5 l-14 5z M46 -106 l14 5 l-14 5z" fill="#a066e8" stroke="${L}" stroke-width="2"/>` },

    { id: "garden", cat: "room", name: "花園", price: 0 },
    { id: "beach", cat: "room", name: "海邊", price: 5 },
    { id: "night", cat: "room", name: "星空", price: 8 },
    { id: "candy", cat: "room", name: "糖果屋", price: 10 },
    { id: "space", cat: "room", name: "太空", price: 15 },
  ];
  const CATS = [
    { id: "hat", name: "帽子" }, { id: "glasses", name: "眼鏡" }, { id: "neck", name: "脖子" }, { id: "deco", name: "裝飾" }, { id: "room", name: "房間" },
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

  /* 房間裡擺好的裝飾（座標和 roomSvg 一樣是 400×260）；地墊先畫，其他依照前後（y）排，越前面越晚畫 */
  function decoSvg() {
    const placed = Object.entries(state.deco || {}).map(([id, p]) => ({ it: byId(id), p })).filter(d => d.it && d.it.cat === "deco");
    placed.sort((a, b) => (b.it.under ? 1 : 0) - (a.it.under ? 1 : 0) || a.p[1] - b.p[1]);
    return placed.map(({ it, p }) => `<g class="bd-deco" data-deco="${it.id}" transform="translate(${p[0]} ${p[1]})">${it.svg}</g>`).join("");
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
  state.deco = state.deco || {};     // 擺在房間的裝飾：{ id: [x, y] }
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
  .bd-ov { position: fixed; inset: 0; z-index: 70; display: grid; place-items: center; background: rgba(255, 244, 224, .85); padding: 20px; }
  .bd-ov[hidden] { display: none; }
  .bd-card { background: #fff; border-radius: 32px; padding: 20px 28px 26px; max-width: 460px; width: 100%; text-align: center; display: flex; flex-direction: column;
    align-items: center; gap: 10px; box-shadow: 0 14px 40px rgba(140, 80, 20, .25); font-family: "PingFang TC", "Noto Sans TC", system-ui, sans-serif; color: ${L};
    animation: bd-pop .45s cubic-bezier(.2, 1.5, .4, 1); }
  .bd-card .bd-big { width: 150px; height: 150px; }
  .bd-card .bd-t { font-size: 34px; font-weight: 800; color: #ff6b6b; letter-spacing: .08em; }
  .bd-card .bd-m { font-size: 26px; font-weight: 800; line-height: 1.4; }
  .bd-card .bd-go { display: inline-flex; align-items: center; justify-content: center; min-width: 220px; height: 72px; padding: 0 28px; margin-top: 6px; border: none;
    border-radius: 26px; background: #ff7a59; color: #fff; font-family: inherit; font-size: 28px; font-weight: 800; line-height: 1; text-decoration: none; box-shadow: 0 6px 0 #d85a3c; cursor: pointer; }
  .bd-card .bd-stay { border: none; background: none; color: #8a7768; font-family: inherit; font-size: 18px; font-weight: 700; padding: 10px; cursor: pointer; }
  .bd-mchip { position: fixed; z-index: 55; right: max(12px, env(safe-area-inset-right)); bottom: max(12px, env(safe-area-inset-bottom));
    display: inline-flex; align-items: center; gap: 6px; padding: 4px 16px 4px 4px; border-radius: 999px; background: #fff; color: ${L}; text-decoration: none;
    font: 800 24px/1 "Arial Rounded MT Bold", "PingFang TC", system-ui, sans-serif; box-shadow: 0 5px 0 #ffe3b8, 0 8px 20px rgba(140, 80, 20, .2); }
  .bd-mchip .bd-head { width: 52px; height: 52px; }
  @keyframes bd-pop { from { transform: scale(.5); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .bd-toast, .bd-toast .bd-chick, .bd-eyes, .bd-card { animation: none !important; transition: none !important; } }`;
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
    ITEMS, CATS, byId, roomSvg, decoSvg, chickSvg, chirp, STAR,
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
      if (it.cat === "deco") state.deco[id] = it.def.slice();   // 買了就直接擺進房間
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
    /* 裝飾：放進房間／收起來；移到 (x, y) */
    toggleDeco(id) {
      const it = byId(id);
      if (!it || it.cat !== "deco" || !state.own.includes(id)) return false;
      if (state.deco[id]) delete state.deco[id]; else state.deco[id] = it.def.slice();
      save();
      return !!state.deco[id];
    },
    placeDeco(id, x, y) {
      if (!state.deco[id]) return;
      state.deco[id] = [Math.round(Math.min(385, Math.max(15, x))), Math.round(Math.min(258, Math.max(30, y)))];
      save();
    },
    renderChips,
  };
  window.Buddy = Buddy;

  /* ===== 任務模式：從小雞城市進來的遊戲（網址有 ?mission=1&quest=…&goal=…） =====
   *   Buddy.mission                    沒有任務時是 null
   *   Buddy.missionIntro(文字, 開始)    顯示任務卡，小朋友按「開始！」才開始（順便讓 iPad 可以出聲）
   *   Buddy.missionStep(n)             完成 n 個；到達目標就顯示「任務完成！回到小雞城市」 */
  const qs = new URLSearchParams(location.search);
  // embed=1：開在大富翁的小視窗裡；完成時通知外面的棋盤，不跳去小雞城市
  const mission = qs.get("mission") ? { quest: qs.get("quest") || "", goal: Math.max(1, +qs.get("goal") || 1), n: 0, done: false, embed: qs.get("embed") === "1" } : null;
  if (mission && mission.embed) {      // 在小視窗裡：藏起會跳離遊戲的連結（遊戲目錄、小雞的家、小雞城市）
    const st = document.createElement("style");
    st.textContent = 'a[href="/"], a[href="/house/"], a[href="/city/"], a[href="../"] { display: none !important; }';
    document.head.appendChild(st);
  }
  let chipEl = null, ovEl = null;
  function speak(text) {
    if (!("speechSynthesis" in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "zh-TW"; u.rate = 0.95; u.pitch = 1.3;
      const vs = speechSynthesis.getVoices();
      const v = vs.find(v => /zh[-_]TW/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang));
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) { /* 不支援就算了 */ }
  }
  function overlay(html) {
    injectCss();
    if (!ovEl) { ovEl = document.createElement("div"); ovEl.className = "bd-ov"; document.body.appendChild(ovEl); }
    ovEl.innerHTML = html;
    ovEl.hidden = false;
    return ovEl;
  }
  function renderMissionChip() {
    if (!mission || mission.noChip) return;
    injectCss();
    if (!chipEl) { chipEl = document.createElement(mission.embed ? "span" : "a"); chipEl.className = "bd-mchip"; if (!mission.embed) chipEl.href = "/city/"; document.body.appendChild(chipEl); }
    chipEl.setAttribute("aria-label", `任務 ${Math.min(mission.n, mission.goal)}/${mission.goal}，點一下回小雞城市`);
    chipEl.innerHTML = `${chickSvg(null, "bd-head")}<span>${Math.min(mission.n, mission.goal)}/${mission.goal}</span>`;
  }
  Buddy.mission = mission;
  Buddy.missionIntro = (text, start, opts) => {
    if (!mission) return false;
    if (opts && opts.chip === false) mission.noChip = true;
    const ov = overlay(`<div class="bd-card">${chickSvg(null, "bd-big")}<div class="bd-t">任務</div><div class="bd-m"></div><button class="bd-go" type="button">開始！</button></div>`);
    ov.querySelector(".bd-m").textContent = text;
    ov.querySelector(".bd-go").addEventListener("click", () => { ov.hidden = true; chirp(); speak(text); renderMissionChip(); start(); });
    return true;
  };
  Buddy.missionStep = (k = 1) => {
    if (!mission || mission.done) return;
    mission.n += k;
    renderMissionChip();
    if (mission.n < mission.goal) return;
    mission.done = true;
    if (mission.embed) {
      setTimeout(() => {
        overlay(`<div class="bd-card">${chickSvg(null, "bd-big")}<div class="bd-t">過關了！</div></div>`);
        chirp();
        try { window.parent.postMessage({ type: "buddy-mission", quest: mission.quest }, location.origin); } catch (e) { /* 不是在小視窗裡 */ }
      }, 900);
      return;
    }
    try { localStorage.setItem("city-result", JSON.stringify({ quest: mission.quest, at: Date.now() })); } catch (e) { /* 存不了就沒有獎勵 */ }
    setTimeout(() => {      // 先讓遊戲自己的「答對了」播完
      const ov = overlay(`<div class="bd-card">${chickSvg(null, "bd-big")}<div class="bd-t">任務完成！</div><a class="bd-go" href="/city/">回到小雞城市</a><button class="bd-stay" type="button">再玩一下</button></div>`);
      ov.querySelector(".bd-stay").addEventListener("click", () => { ov.hidden = true; });
      chirp();
      speak("任務完成！回到小雞城市拿獎勵吧");
    }, 1600);
  };

  /* ===== 自動更新 =====
   * 加到 iPad 主畫面的網頁 App，切回來時不會重新載入；GitHub Pages 又會讓瀏覽器快取 10 分鐘。
   * 所以每次打開、從背景切回來時，略過快取問伺服器「這一頁最後更新的時間」，比手上這一版新就重新載入
   * （網址加上 ?v=… 繞過快取）。進度都在 localStorage，重新載入不會不見。
   * 5 分鐘內最多自動重新載入一次，萬一伺服器還沒全部換新，也不會一直重整。 */
  const shownAt = Date.parse(document.lastModified);   // 手上這一版的 Last-Modified；伺服器沒給時是現在時間，就不會誤判
  const RELOAD_KEY = "bd-reload-at";
  let checking = false;
  async function checkUpdate() {
    if (checking || !/^https?:$/.test(location.protocol) || isNaN(shownAt) || navigator.onLine === false) return false;
    checking = true;
    try {
      const r = await fetch(location.pathname, { method: "HEAD", cache: "no-store" });
      const lm = Date.parse(r.headers.get("last-modified") || "");
      if (!r.ok || isNaN(lm) || lm <= shownAt + 1000) return false;
      if (Date.now() - (+read(RELOAD_KEY) || 0) < 5 * 60e3) return false;
      try { localStorage.setItem(RELOAD_KEY, JSON.stringify(Date.now())); } catch (e) { return false; }   // 記不住就不要自動重整，免得一直重來
      const note = document.createElement("div");
      note.textContent = "有新版本，更新中…";
      note.style.cssText = `position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:100;background:#fff;color:${L};` +
        "padding:12px 22px;border-radius:999px;font:800 20px/1.2 'PingFang TC',system-ui,sans-serif;box-shadow:0 6px 20px rgba(140,80,20,.25)";
      document.body.appendChild(note);
      const u = new URL(location.href);
      u.searchParams.set("v", lm.toString(36));
      setTimeout(() => location.replace(u.href), 700);
      return true;
    } catch (e) {
      return false;   // 離線或伺服器沒回應：照常玩舊版
    } finally {
      checking = false;
    }
  }
  Buddy.checkUpdate = checkUpdate;
  setTimeout(checkUpdate, 1200);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkUpdate(); });
  addEventListener("pageshow", e => { if (e.persisted) checkUpdate(); });

  function init() { injectCss(); renderChips(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  // 從別的分頁（例如小雞的家）回來時更新星星數
  addEventListener("pageshow", () => { const s = read(KEY); if (s) { state = Object.assign(state, s); renderChips(); } });
  addEventListener("storage", e => { if (e.key === KEY && e.newValue) { try { state = Object.assign(state, JSON.parse(e.newValue)); renderChips(); } catch (err) { /* 忽略 */ } } });
})();
