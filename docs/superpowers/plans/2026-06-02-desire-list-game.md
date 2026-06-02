# 渴望清單：人生三階段（desire-list）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在現有 React + Vite + Tailwind 站台新增第六個遊戲「渴望清單：人生三階段」，一個 PeerJS 點對點多人遊戲：主持人開房、玩家掃 QR 加入、走過三個人生階段選擇有限的人生追求，最後各自看到個人反思與全體匿名統計。

**Architecture:** 每個遊戲是一個 page component（接 `onBack`），在 `App.jsx`（hash 路由）與 `Home.jsx`（卡片）註冊。本遊戲拆為：純資料 `data.js`、純邏輯 `logic.js`（可用 node:test 單測）、PeerJS 連線 hook `usePeerRoom.js`、QR 元件 `QrCode.jsx`、主元件 `DesireList.jsx`（依 state 切換視圖）。連線資料用 React state 驅動畫面，`peer`/`connections` 放 ref。

**Tech Stack:** React, Vite, Tailwind, framer-motion, lucide-react, peerjs, qrcode, node:test（native test runner）。

---

## File Structure

```
src/pages/DesireList.jsx              主元件：依 state 切換 首頁/主持人/玩家 視圖
src/pages/desire-list/
  data.js                             stages、choices、categories、設定預設值、討論/分析文案（純資料 + 純函式）
  logic.js                            純彙整/分析函式（stageCounts / statsForSelections / aggregateByCategory / stageCategoryPercents / personalAnalysis）
  logic.test.js                       node:test 單元測試
  usePeerRoom.js                      PeerJS host/player 連線邏輯 hook
  QrCode.jsx                          用 qrcode 套件把加入連結畫成 <img>
```

修改：

- `package.json`：新增 `peerjs`、`qrcode` 依賴；新增 `test` script。
- `src/App.jsx`：route 查表前先去掉 query；註冊 `desire-list`。
- `src/pages/Home.jsx`：新增遊戲卡片。
- `README.md`：更新多人模式備註。

---

## Task 1: 新增依賴與測試指令

**Files:**

- Modify: `package.json`

- [ ] **Step 1: 安裝套件**

Run:

```bash
npm install peerjs qrcode
```

Expected: `peerjs` 與 `qrcode` 出現在 `package.json` 的 `dependencies`，安裝成功無錯誤。

- [ ] **Step 2: 新增 test script**

在 `package.json` 的 `scripts` 區塊新增（放在 `"lint"` 之前或之後皆可）：

```json
    "test": "node --test src/**/*.test.js",
```

最終 `scripts` 例如：

```json
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "node --test src/**/*.test.js",
    "lint": "oxlint",
    "lint:fix": "oxlint --fix",
    "format": "oxfmt",
    "format:check": "oxfmt --check"
  },
```

- [ ] **Step 3: 驗證**

Run: `npm run test`
Expected: 因為還沒有測試檔，輸出 `tests 0`（或找不到檔案的 glob 訊息），不報安裝錯誤即可。

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: add peerjs, qrcode deps and node:test script"
```

---

## Task 2: 建立純資料 data.js

**Files:**

- Create: `src/pages/desire-list/data.js`

- [ ] **Step 1: 建立 data.js（原樣移植 preview 內容）**

```js
// 三個人生階段。每個 choice 為 [id, 標題, 說明, 分類, 子標籤]。
export const STAGES = [
  {
    id: "student",
    label: "第一階段",
    title: "學生時期",
    question: "我現在最想要什麼？",
    intro:
      "你正在成長。朋友、成績、娛樂、家人的肯定，以及你與神的關係，都在你的生活中出現。請選出最想保留的追求。",
    choices: [
      ["allowance", "更多零用錢", "可以買喜歡的東西", "possession", "money"],
      ["friends", "真正的好朋友", "有人理解與陪伴你", "relationship", "companionship"],
      ["popular", "很受歡迎", "在群體中被喜歡", "achievement", "recognition"],
      ["grades", "成績進步", "得到肯定並達成目標", "achievement", "career"],
      ["gaming", "更多遊戲與手機時間", "享受娛樂與放鬆", "possession", "comfort"],
      ["appearance", "好看的外表與穿搭", "在別人眼中更有魅力", "achievement", "recognition"],
      ["familyPraise", "家人的關心與肯定", "感受到支持與歸屬", "relationship", "family"],
      ["worship", "參加聚會", "保持與信仰群體的連結", "faith", "worship"],
      ["prayer", "禱告生活", "把心裡的事帶到神面前", "faith", "prayer"],
      ["devotion", "讀經與靈修", "認識神的話語", "faith", "devotion"],
      ["care", "幫助被忽略的人", "注意到別人的需要", "righteousness", "mercy"],
      ["honesty", "誠實，即使吃虧", "沒有掌聲也選擇正確", "righteousness", "integrity"],
      ["reconcile", "與人和好", "不讓傷害持續擴大", "righteousness", "peace"],
    ],
  },
  {
    id: "youngAdult",
    label: "第二階段",
    title: "青年／初入社會",
    question: "當人生開始變忙",
    intro:
      "選擇增加、壓力也增加：收入、感情、學歷、人際與未來方向。原本重視的事，現在是否仍有位置？",
    choices: [
      ["salary", "穩定薪水", "能負擔自己的生活", "possession", "money"],
      ["highpay", "高薪工作", "擁有更多選擇與享受", "possession", "money"],
      ["romance", "戀愛關係", "找到喜歡並理解你的人", "relationship", "companionship"],
      ["network", "豐富社交生活", "擴大人際圈與機會", "achievement", "recognition"],
      ["degree", "理想學歷或證照", "為未來打下基礎", "achievement", "career"],
      ["dreamjob", "喜歡的工作", "投入有興趣的方向", "achievement", "career"],
      ["social", "社群人氣", "被更多人注意與認同", "achievement", "recognition"],
      ["travel", "旅行與休閒", "過精彩有質感的生活", "possession", "comfort"],
      ["familyTime", "陪伴家人", "不讓忙碌切斷關係", "relationship", "family"],
      ["worship2", "固定參加聚會", "在忙碌中仍分別時間給神", "faith", "worship"],
      ["prayer2", "固定禱告", "在壓力中仍尋求神", "faith", "prayer"],
      ["devotion2", "讀經與靈修", "讓信仰不只停留於習慣", "faith", "devotion"],
      ["honesty2", "誠實面對學業與工作", "不因利益而欺騙", "righteousness", "integrity"],
      ["serve2", "關心弱勢與服事", "將時間給有需要的人", "righteousness", "mercy"],
      ["principle2", "持守信仰原則", "即使不同也不妥協", "righteousness", "courage"],
    ],
  },
  {
    id: "adult",
    label: "第三階段",
    title: "成人／事業家庭期",
    question: "當你擁有更多，也承擔更多",
    intro: "金錢、家庭、工作、影響力與責任都變得真實。當每一項都看似重要時，你最後仍會留下什麼？",
    choices: [
      ["income", "高收入", "擁有更充裕的生活", "possession", "money"],
      ["freedom", "財務自由", "不再被金錢壓力限制", "possession", "money"],
      ["promotion", "升遷與領導地位", "擁有成就與影響力", "achievement", "career"],
      ["startup", "創業成功", "建立自己的事業", "achievement", "career"],
      ["marriage", "幸福婚姻與家庭", "擁有穩定親密的家", "relationship", "family"],
      ["children", "孩子的成就", "看見下一代成功", "relationship", "family"],
      ["house", "房子與舒適生活", "擁有理想生活環境", "possession", "comfort"],
      ["status", "社會地位與肯定", "被人尊重與看重", "achievement", "recognition"],
      ["worship3", "穩定聚會", "即使忙碌仍親近神", "faith", "worship"],
      ["prayer3", "禱告與倚靠神", "在責任中仍尋求神", "faith", "prayer"],
      ["devotion3", "靈修與信仰傳承", "讓信仰影響家庭生命", "faith", "devotion"],
      ["justice3", "公義與誠信", "在利益中仍不失原則", "righteousness", "integrity"],
      ["mercy3", "憐憫與分享", "願意分享自己的資源", "righteousness", "mercy"],
      ["serve3", "服事與承擔", "將能力用於神與人", "righteousness", "service"],
      ["blessing3", "成為別人的祝福", "不只為自己成功而活", "righteousness", "mission"],
    ],
  },
];

export const CATEGORIES = {
  possession: "個人擁有",
  achievement: "成就認同",
  relationship: "親密關係",
  faith: "信仰操練",
  righteousness: "行義與服事",
};

export const DEFAULT_CONFIG = { pickCount: 5, anonymous: true, showInterim: true };

export const APP_NAME = "渴望清單：人生三階段";
export const SCRIPTURE = "飢渴慕義的人有福了！因為他們必得飽足。";
export const SCRIPTURE_REF = "馬太福音 5:6";

// 帶領討論文字（依階段 id）。
export function discussion(stageId) {
  if (stageId === "student")
    return "哪些選項是我們很自然就想得到的？為什麼「禱告」「誠實」「幫助人」可能不是最先被選的？";
  if (stageId === "youngAdult")
    return "人生變忙時，哪些選項最容易被移除？我們是否會把信仰變成「有空才做」的事？";
  return "金錢、家庭與工作本身不是錯的；當它們都很重要時，怎樣才算仍然飢渴慕義？";
}

// 依 demo 玩家序號產生作答（沿用 preview 的 pattern 與旋轉）。
export function demoPattern(stageId, idx, count) {
  const pattern =
    stageId === "student"
      ? [0, 1, 3, 7, 8, 10, 11, 12]
      : stageId === "youngAdult"
        ? [0, 1, 2, 4, 8, 9, 10, 12, 13]
        : [0, 1, 2, 4, 8, 9, 11, 12, 14];
  const rotated = pattern.map((_, j) => pattern[(j + idx) % pattern.length]);
  const stage = STAGES.find((s) => s.id === stageId);
  return rotated.slice(0, count).map((i) => stage.choices[i][0]);
}
```

- [ ] **Step 2: 驗證可被 import**

Run:

```bash
node --input-type=module -e "import('./src/pages/desire-list/data.js').then(m=>console.log(m.STAGES.length, m.STAGES[0].choices.length, m.demoPattern('student',0,5)))"
```

Expected: 印出 `3 13 [ 'allowance', 'friends', 'grades', 'worship', 'prayer' ]`

- [ ] **Step 3: Commit**

```bash
git add src/pages/desire-list/data.js
git commit -m "feat(desire-list): add stages, choices and config data"
```

---

## Task 3: 純彙整/分析邏輯 logic.js（TDD with node:test）

**Files:**

- Create: `src/pages/desire-list/logic.test.js`
- Create: `src/pages/desire-list/logic.js`

- [ ] **Step 1: 寫失敗測試**

Create `src/pages/desire-list/logic.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { STAGES } from "./data.js";
import {
  stageCounts,
  statsForSelections,
  aggregateByCategory,
  stageCategoryPercents,
  personalAnalysis,
} from "./logic.js";

const players = {
  a: { selections: { student: ["allowance", "friends", "worship", "prayer", "honesty"] } },
  b: { selections: { student: ["allowance", "grades", "worship", "devotion", "care"] } },
};

test("stageCounts 統計每個選項被選次數", () => {
  const counts = stageCounts(STAGES[0], players);
  assert.equal(counts.allowance, 2);
  assert.equal(counts.worship, 2);
  assert.equal(counts.friends, 1);
  assert.equal(counts.popular, 0);
});

test("statsForSelections 累計各分類並記錄出現信仰/行義的階段", () => {
  const stats = statsForSelections({
    student: ["worship", "honesty", "allowance"],
    adult: ["prayer3", "mercy3"],
  });
  assert.equal(stats.totals.faith, 2); // worship + prayer3
  assert.equal(stats.totals.righteousness, 2); // honesty + mercy3
  assert.equal(stats.totals.possession, 1); // allowance
  assert.deepEqual(stats.faithStages.sort(), ["adult", "student"]);
  assert.deepEqual(stats.righteousnessStages.sort(), ["adult", "student"]);
});

test("aggregateByCategory 跨所有階段加總分類", () => {
  const totals = aggregateByCategory(players);
  assert.equal(totals.faith, 4); // a: worship+prayer, b: worship+devotion
  assert.equal(totals.possession, 2); // a+b allowance
});

test("stageCategoryPercents 每階段回傳分類計數與選擇總數", () => {
  const rows = stageCategoryPercents(players);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].stage.id, "student");
  assert.equal(rows[0].t.faith, 4);
  assert.equal(rows[0].selections, 10); // 2 人各 5 項
});

test("personalAnalysis 三階段都有信仰時給出對應結語", () => {
  const stats = { faithStages: ["student", "youngAdult", "adult"], righteousnessStages: [] };
  assert.match(personalAnalysis(stats), /三個階段中，你都/);
});

test("personalAnalysis 完全沒有信仰與行義時給出對應結語", () => {
  const stats = { faithStages: [], righteousnessStages: [] };
  assert.match(personalAnalysis(stats), /自己所擁有、成就或關係/);
});
```

- [ ] **Step 2: 跑測試確認失敗**

Run: `npm run test`
Expected: FAIL，訊息類似 `Cannot find module './logic.js'`。

- [ ] **Step 3: 實作 logic.js**

Create `src/pages/desire-list/logic.js`:

```js
import { STAGES } from "./data.js";

const EMPTY_TOTALS = () => ({
  possession: 0,
  achievement: 0,
  relationship: 0,
  faith: 0,
  righteousness: 0,
});

// 某階段每個選項被選的次數（players 為 { id: { selections } } 物件）。
export function stageCounts(stage, players) {
  const counts = {};
  stage.choices.forEach((c) => (counts[c[0]] = 0));
  Object.values(players).forEach((p) =>
    (p.selections?.[stage.id] || []).forEach((id) => {
      counts[id] = (counts[id] || 0) + 1;
    }),
  );
  return counts;
}

// 單一玩家 selections 的分類統計，以及出現信仰/行義的階段清單。
export function statsForSelections(selections) {
  const totals = EMPTY_TOTALS();
  const faithStages = [];
  const righteousnessStages = [];
  STAGES.forEach((stage) =>
    (selections[stage.id] || []).forEach((id) => {
      const c = stage.choices.find((x) => x[0] === id);
      if (!c) return;
      totals[c[3]]++;
      if (c[3] === "faith" && !faithStages.includes(stage.id)) faithStages.push(stage.id);
      if (c[3] === "righteousness" && !righteousnessStages.includes(stage.id))
        righteousnessStages.push(stage.id);
    }),
  );
  return { totals, faithStages, righteousnessStages };
}

// 跨所有玩家、所有階段的分類總計。
export function aggregateByCategory(players) {
  const totals = EMPTY_TOTALS();
  Object.values(players).forEach((p) =>
    STAGES.forEach((stage) =>
      (p.selections?.[stage.id] || []).forEach((id) => {
        const c = stage.choices.find((x) => x[0] === id);
        if (c) totals[c[3]]++;
      }),
    ),
  );
  return totals;
}

// 每個階段的分類計數與該階段被選總數（selections 至少為 1 以免除以 0）。
export function stageCategoryPercents(players) {
  return STAGES.map((stage) => {
    const t = EMPTY_TOTALS();
    let selections = 0;
    Object.values(players).forEach((p) =>
      (p.selections?.[stage.id] || []).forEach((id) => {
        const c = stage.choices.find((x) => x[0] === id);
        if (c) {
          t[c[3]]++;
          selections++;
        }
      }),
    );
    return { stage, t, selections: selections || 1 };
  });
}

// 依個人 stats 給出反思結語（沿用 preview 文案）。
export function personalAnalysis(stats) {
  const f = stats.faithStages.length;
  const r = stats.righteousnessStages.length;
  if (f === 3)
    return "三個階段中，你都為聚會、禱告或靈修保留了位置。當人生選項越來越多時，你仍持續選擇親近神。接下來可思想：這些渴望如何成為實際生活節奏？";
  if (f >= 1 && !stats.faithStages.includes("adult"))
    return "你曾將信仰放入重要選擇中，但隨著責任與機會增加，信仰操練在最後階段被其他追求取代。工作與家庭都是美好的；問題是，忙碌中是否仍為神保留位置？";
  if (f === 1 && stats.faithStages.includes("adult"))
    return "在人生責任增加後，你將信仰操練放回重要選擇。這提醒我們：成熟與壓力，也可能使人重新察覺自己需要神。";
  if (f === 0 && r >= 2)
    return "你多次選擇誠信、憐憫或服事，顯示你在意合宜的生命與別人的需要。可繼續思想：行義與親近神，如何在生命中彼此支持？";
  if (f === 0 && r === 0)
    return "你的選擇多集中在自己所擁有、成就或關係。這些並非壞事；八福邀請我們追問：除了得到更多，我是否也渴望神所喜悅的生命？";
  return "你在不同階段保留了部分信仰與行義的追求，也讓其他人生重要事項進入清單。請思想：什麼情況最容易擠走你對神與義的渴望？";
}
```

- [ ] **Step 4: 跑測試確認通過**

Run: `npm run test`
Expected: PASS，全部測試通過（6 個 test）。

- [ ] **Step 5: Commit**

```bash
git add src/pages/desire-list/logic.js src/pages/desire-list/logic.test.js
git commit -m "feat(desire-list): add aggregation/analysis logic with node:test"
```

---

## Task 4: App.jsx 路由解析與註冊

**Files:**

- Modify: `src/App.jsx`

- [ ] **Step 1: 註冊路由並去除 query 再查表**

把 `src/App.jsx` 改為：

```jsx
import React from "react";
import Home from "./pages/Home.jsx";
import TimePlannerGame from "./pages/TimePlannerGame.jsx";
import InfiniteScrollTrap from "./pages/InfiniteScrollTrap.jsx";
import AttentionGame from "./pages/AttentionGame.jsx";
import LLMJourney from "./pages/LLMJourney.jsx";
import TraceMe from "./pages/TraceMe.jsx";
import DesireList from "./pages/DesireList.jsx";
import { useHashRoute } from "./lib/useHashRoute.js";

const ROUTES = {
  "time-planner": TimePlannerGame,
  "scroll-trap": InfiniteScrollTrap,
  "attention-game": AttentionGame,
  "llm-journey": LLMJourney,
  "trace-me": TraceMe,
  "desire-list": DesireList,
};

export default function App() {
  const { route, navigate } = useHashRoute();
  const goHome = () => navigate("");

  // route 可能帶 query（例如 desire-list?join=ABC），查表前先取純路徑。
  const path = route.split("?")[0];
  const Game = ROUTES[path];
  if (Game) return <Game onBack={goHome} />;

  return <Home />;
}
```

- [ ] **Step 2: 驗證 build（DesireList 尚未建立會失敗，先建空殼）**

先建立暫時的 `src/pages/DesireList.jsx` 佔位，避免 import 失敗：

```jsx
import React from "react";
export default function DesireList({ onBack }) {
  return <button onClick={onBack}>desire-list placeholder</button>;
}
```

Run: `npm run build`
Expected: build 成功。

- [ ] **Step 3: Commit**

```bash
git add src/App.jsx src/pages/DesireList.jsx
git commit -m "feat(desire-list): register route and strip query before lookup"
```

---

## Task 5: Home.jsx 新增遊戲卡片

**Files:**

- Modify: `src/pages/Home.jsx`

- [ ] **Step 1: 匯入 icon**

把 `Home.jsx` 第 3 行的 import 改為加入 `HeartHandshake`：

```jsx
import {
  Clock,
  Smartphone,
  ArrowRight,
  Newspaper,
  Brain,
  Search,
  HeartHandshake,
} from "lucide-react";
```

- [ ] **Step 2: 在 GAMES 陣列末端（trace-me 物件之後、`];` 之前）新增卡片**

```jsx
  {
    id: "desire-list",
    title: "渴望清單",
    tagline: "八福互動 · 多人連線",
    description:
      "主持人開房、手機掃 QR 加入；走過學生、青年、成人三階段，每次只能保留有限的人生追求，看看人生越忙時神與義是否仍有位置。",
    icon: HeartHandshake,
    accent: "from-emerald-100 to-amber-100",
    iconBg: "bg-emerald-200/60 text-emerald-700",
    status: "live",
  },
```

- [ ] **Step 3: 驗證**

Run: `npm run build && npm run lint`
Expected: build 與 lint 皆通過。

- [ ] **Step 4: Commit**

```bash
git add src/pages/Home.jsx
git commit -m "feat(desire-list): add home page card"
```

---

## Task 6: PeerJS 連線 hook usePeerRoom.js

**Files:**

- Create: `src/pages/desire-list/usePeerRoom.js`

說明：此 hook 封裝主持人/玩家兩種角色的連線。畫面相關狀態用 `useState`（透過 reducer 風格的 setter 更新）；`peer` 與 `connections` Map 放 `useRef`。對外回傳狀態與操作函式。

- [ ] **Step 1: 建立 usePeerRoom.js**

```js
import { useCallback, useRef, useState } from "react";
import Peer from "peerjs";
import { STAGES, DEFAULT_CONFIG, demoPattern } from "./data.js";

const HOST_PLAYER_ID = "host-self";

// 組出加入連結：保留現有 origin + pathname（含 GitHub Pages base），hash 指向本遊戲並帶 join 參數。
export function buildJoinUrl(hostId) {
  const base = window.location.href.split("#")[0];
  return `${base}#/desire-list?join=${encodeURIComponent(hostId || "")}`;
}

export function usePeerRoom() {
  const [role, setRole] = useState(null); // 'host' | 'player'
  const [phase, setPhase] = useState("lobby"); // lobby|playing|reveal|result|join|submitted|wait
  const [stageIndex, setStageIndex] = useState(-1);
  const [config, setConfig] = useState({ ...DEFAULT_CONFIG });
  const [players, setPlayers] = useState({});
  const [mySelections, setMySelections] = useState({});
  const [roomCode, setRoomCode] = useState("");
  const [hostId, setHostId] = useState("");
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState("");
  const [isDemo, setIsDemo] = useState(false);

  const peerRef = useRef(null);
  const connsRef = useRef(new Map()); // playerId -> conn
  const connRef = useRef(null); // player 端對 host 的連線
  const meIdRef = useRef(null);

  // --- 主持人 ---
  const setupHost = useCallback((hostNickname) => {
    const name = hostNickname?.trim() || "主持人";
    setRole("host");
    setPhase("lobby");
    setError("");
    setNickname(name);
    meIdRef.current = HOST_PLAYER_ID;
    setPlayers({
      [HOST_PLAYER_ID]: { id: HOST_PLAYER_ID, nickname: name, selections: {}, isHost: true },
    });

    const peer = new Peer();
    peerRef.current = peer;
    peer.on("open", (id) => {
      setHostId(id);
      setRoomCode(id.slice(0, 6).toUpperCase());
    });
    peer.on("connection", (conn) => {
      conn.on("data", (data) => handleHostMessage(conn, data));
      conn.on("close", () => removePlayerByConn(conn));
    });
    peer.on("error", (err) => setError("連線服務無法使用：" + err.type));
  }, []);

  const handleHostMessage = useCallback((conn, data) => {
    if (!data || !data.type) return;
    if (data.type === "join") {
      const id = data.playerId;
      connsRef.current.set(id, conn);
      setPlayers((prev) => ({
        ...prev,
        [id]: { id, nickname: String(data.nickname || "玩家").slice(0, 16), selections: {} },
      }));
      // 用目前 state 回覆 joined。
      setConfig((cfg) => {
        setPhase((ph) => {
          setStageIndex((si) => {
            conn.send({ type: "joined", config: cfg, phase: ph, stageIndex: si });
            return si;
          });
          return ph;
        });
        return cfg;
      });
    } else if (data.type === "submit") {
      setPhase((ph) => {
        if (ph !== "playing") return ph;
        setStageIndex((si) => {
          const stage = STAGES[si];
          const valid = new Set(stage.choices.map((c) => c[0]));
          setConfig((cfg) => {
            const chosen = (data.choices || [])
              .filter((id) => valid.has(id))
              .slice(0, cfg.pickCount);
            if (chosen.length === cfg.pickCount) {
              setPlayers((prev) => {
                const p = prev[data.playerId];
                if (!p) return prev;
                return {
                  ...prev,
                  [data.playerId]: { ...p, selections: { ...p.selections, [stage.id]: chosen } },
                };
              });
              conn.send({ type: "accepted", stageId: stage.id });
            }
            return cfg;
          });
          return si;
        });
        return ph;
      });
    }
  }, []);

  const removePlayerByConn = useCallback((conn) => {
    let removedId = null;
    connsRef.current.forEach((c, id) => {
      if (c === conn) removedId = id;
    });
    if (removedId) {
      connsRef.current.delete(removedId);
      setPlayers((prev) => {
        const next = { ...prev };
        delete next[removedId];
        return next;
      });
    }
  }, []);

  const broadcast = useCallback((msg) => {
    connsRef.current.forEach((c) => {
      if (c.open) c.send(msg);
    });
  }, []);

  const updateConfig = useCallback((patch) => setConfig((c) => ({ ...c, ...patch })), []);

  const setHostNickname = useCallback((name) => {
    const n = name.trim() || "主持人";
    setNickname(n);
    setPlayers((prev) => ({ ...prev, [HOST_PLAYER_ID]: { ...prev[HOST_PLAYER_ID], nickname: n } }));
  }, []);

  const addDemoPlayers = useCallback(() => {
    const names = ["小恩", "立晴", "阿哲", "恩祈", "宇凡", "安安", "以琳", "家豪"];
    setPlayers((prev) => {
      const next = { ...prev };
      names.forEach((n, i) => {
        const id = "demo-" + i;
        if (!next[id]) next[id] = { id, nickname: n, selections: {}, demo: true };
      });
      return next;
    });
    setIsDemo(true);
  }, []);

  const startGame = useCallback(() => {
    setStageIndex(0);
    setPhase("playing");
    setConfig((cfg) => {
      broadcast({ type: "stage", stageIndex: 0, config: cfg });
      return cfg;
    });
  }, [broadcast]);

  // 主持人在自己畫面切換選項。
  const toggleHostChoice = useCallback((id) => {
    setStageIndex((si) => {
      const stageId = STAGES[si].id;
      setConfig((cfg) => {
        setMySelections((prev) => {
          let sel = prev[stageId] || [];
          if (sel.includes(id)) sel = sel.filter((x) => x !== id);
          else if (sel.length < cfg.pickCount) sel = [...sel, id];
          return { ...prev, [stageId]: sel };
        });
        return cfg;
      });
      return si;
    });
  }, []);

  const submitHostChoice = useCallback(() => {
    setStageIndex((si) => {
      const stage = STAGES[si];
      setConfig((cfg) => {
        setMySelections((sels) => {
          const sel = sels[stage.id] || [];
          if (sel.length === cfg.pickCount) {
            setPlayers((prev) => ({
              ...prev,
              [HOST_PLAYER_ID]: {
                ...prev[HOST_PLAYER_ID],
                selections: { ...prev[HOST_PLAYER_ID].selections, [stage.id]: [...sel] },
              },
            }));
          }
          return sels;
        });
        return cfg;
      });
      return si;
    });
  }, []);

  const fillDemoSelections = useCallback(() => {
    setStageIndex((si) => {
      const stage = STAGES[si];
      setConfig((cfg) => {
        setPlayers((prev) => {
          const next = { ...prev };
          Object.values(next)
            .filter((p) => p.demo)
            .forEach((p, idx) => {
              next[p.id] = {
                ...p,
                selections: {
                  ...p.selections,
                  [stage.id]: demoPattern(stage.id, idx, cfg.pickCount),
                },
              };
            });
          return next;
        });
        return cfg;
      });
      return si;
    });
  }, []);

  const reveal = useCallback(() => {
    setPhase("reveal");
    broadcast({ type: "wait", text: "主持人正在公布匿名統計" });
  }, [broadcast]);

  const advanceStage = useCallback(() => {
    setStageIndex((si) => {
      if (si < STAGES.length - 1) {
        const nextIdx = si + 1;
        setPhase("playing");
        setConfig((cfg) => {
          broadcast({ type: "stage", stageIndex: nextIdx, config: cfg });
          return cfg;
        });
        return nextIdx;
      }
      setPhase("result");
      // 把各自的 selections 傳回各玩家裝置。
      connsRef.current.forEach((c, id) => {
        setPlayers((prev) => {
          if (c.open && prev[id]) c.send({ type: "result", selections: prev[id].selections });
          return prev;
        });
      });
      return si;
    });
  }, [broadcast]);

  // --- 玩家 ---
  const joinRoom = useCallback((targetHostId, playerNickname) => {
    const name = playerNickname?.trim();
    if (!name) {
      setError("請先輸入暱稱。");
      return;
    }
    setRole("player");
    setError("");
    setNickname(name);
    setHostId(targetHostId);
    meIdRef.current = "p-" + Math.random().toString(36).slice(2, 10);

    const peer = new Peer();
    peerRef.current = peer;
    peer.on("open", () => {
      const conn = peer.connect(targetHostId, { reliable: true });
      connRef.current = conn;
      conn.on("open", () => conn.send({ type: "join", playerId: meIdRef.current, nickname: name }));
      conn.on("data", handlePlayerMessage);
      conn.on("error", () => setError("無法連接主持人。"));
    });
    peer.on("error", (err) => setError("連線失敗：" + err.type));
    setPhase("lobby");
  }, []);

  const handlePlayerMessage = useCallback((data) => {
    if (!data || !data.type) return;
    if (data.type === "joined") {
      setConfig(data.config);
      setStageIndex(data.stageIndex);
      setPhase(data.phase === "playing" ? "playing" : "lobby");
    } else if (data.type === "stage") {
      setConfig(data.config);
      setStageIndex(data.stageIndex);
      setPhase("playing");
    } else if (data.type === "accepted") {
      setPhase("submitted");
    } else if (data.type === "wait") {
      setPhase("wait");
    } else if (data.type === "result") {
      setMySelections(data.selections || {});
      setPhase("result");
    }
  }, []);

  // 玩家在自己裝置切換選項。
  const togglePlayerChoice = useCallback((id) => {
    setStageIndex((si) => {
      const stageId = STAGES[si].id;
      setConfig((cfg) => {
        setMySelections((prev) => {
          let sel = prev[stageId] || [];
          if (sel.includes(id)) sel = sel.filter((x) => x !== id);
          else if (sel.length < cfg.pickCount) sel = [...sel, id];
          return { ...prev, [stageId]: sel };
        });
        return cfg;
      });
      return si;
    });
  }, []);

  const submitPlayerChoice = useCallback(() => {
    setStageIndex((si) => {
      const stage = STAGES[si];
      setConfig((cfg) => {
        setMySelections((sels) => {
          const sel = sels[stage.id] || [];
          if (sel.length === cfg.pickCount && connRef.current && connRef.current.open) {
            connRef.current.send({ type: "submit", playerId: meIdRef.current, choices: sel });
          }
          return sels;
        });
        return cfg;
      });
      return si;
    });
  }, []);

  return {
    // state
    role,
    phase,
    stageIndex,
    config,
    players,
    mySelections,
    roomCode,
    hostId,
    nickname,
    error,
    isDemo,
    hostPlayerId: HOST_PLAYER_ID,
    // host actions
    setupHost,
    setHostNickname,
    updateConfig,
    addDemoPlayers,
    startGame,
    toggleHostChoice,
    submitHostChoice,
    fillDemoSelections,
    reveal,
    advanceStage,
    // player actions
    joinRoom,
    togglePlayerChoice,
    submitPlayerChoice,
  };
}
```

> 註：上面用「setter 內讀取最新值」的寫法（例如 `setConfig((cfg)=>{...})`）以取得最新 state 而不需把它們列進 deps，避免 stale closure。這在 React 中是合法的（setter 的更新函式必須是純函式，但這裡僅用來讀值並回傳原值；送訊息的副作用在事件回呼脈絡中可接受）。實作時若 oxlint 對「setter 內副作用」有疑慮，可改用額外的 ref 鏡像（`configRef`、`stageIndexRef`、`playersRef`）在每次 setState 時同步，並於回呼直接讀 ref。優先採用 ref 鏡像版本以求清晰。

- [ ] **Step 2: 改用 ref 鏡像（推薦，較清晰且避免 setter 副作用）**

在 hook 內新增與 state 同步的 ref，並提供統一的更新函式，回呼一律讀 ref：

```js
// 與畫面 state 同步的 ref，供連線回呼讀取最新值。
const configRef = useRef(config);
const phaseRef = useRef(phase);
const stageIndexRef = useRef(stageIndex);
const playersRef = useRef(players);

const setConfigSync = useCallback((next) => {
  setConfig((prev) => {
    const v = typeof next === "function" ? next(prev) : next;
    configRef.current = v;
    return v;
  });
}, []);
const setPhaseSync = useCallback((next) => {
  setPhase((prev) => {
    const v = typeof next === "function" ? next(prev) : next;
    phaseRef.current = v;
    return v;
  });
}, []);
const setStageIndexSync = useCallback((next) => {
  setStageIndex((prev) => {
    const v = typeof next === "function" ? next(prev) : next;
    stageIndexRef.current = v;
    return v;
  });
}, []);
const setPlayersSync = useCallback((next) => {
  setPlayers((prev) => {
    const v = typeof next === "function" ? next(prev) : next;
    playersRef.current = v;
    return v;
  });
}, []);
```

然後把上面 Step 1 所有函式改寫為：讀值時用 `configRef.current` / `phaseRef.current` / `stageIndexRef.current` / `playersRef.current`，寫入時改呼叫對應的 `setXxxSync`。例如 `handleHostMessage` 的 `submit` 分支簡化為：

```js
    } else if (data.type === "submit") {
      if (phaseRef.current !== "playing") return;
      const stage = STAGES[stageIndexRef.current];
      const valid = new Set(stage.choices.map((c) => c[0]));
      const chosen = (data.choices || []).filter((id) => valid.has(id)).slice(0, configRef.current.pickCount);
      if (chosen.length === configRef.current.pickCount) {
        const p = playersRef.current[data.playerId];
        if (!p) return;
        setPlayersSync((prev) => ({
          ...prev,
          [data.playerId]: { ...p, selections: { ...p.selections, [stage.id]: chosen } },
        }));
        conn.send({ type: "accepted", stageId: stage.id });
      }
    }
```

其餘函式同理改寫（`joined` 回覆用三個 ref 直接組訊息；`startGame`/`advanceStage`/`reveal` 用 `configRef.current`、`stageIndexRef.current`、`playersRef.current`）。`toggleHostChoice`/`togglePlayerChoice`/`submitHostChoice`/`submitPlayerChoice` 用 `configRef.current` 與 `stageIndexRef.current` 讀值、`setMySelections`/`setPlayersSync` 寫值。

- [ ] **Step 3: 驗證 build**

Run: `npm run build && npm run lint`
Expected: 皆通過（hook 尚未被使用，只要能編譯）。

- [ ] **Step 4: Commit**

```bash
git add src/pages/desire-list/usePeerRoom.js
git commit -m "feat(desire-list): add usePeerRoom PeerJS connection hook"
```

---

## Task 7: QrCode 元件

**Files:**

- Create: `src/pages/desire-list/QrCode.jsx`

- [ ] **Step 1: 建立 QrCode.jsx**

```jsx
import React, { useEffect, useState } from "react";
import QRCode from "qrcode";

// 把文字（加入連結）非同步轉成 data URL，畫成 <img>。
export default function QrCode({ text, size = 150 }) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let active = true;
    if (!text) {
      setSrc("");
      return;
    }
    QRCode.toDataURL(text, { width: size, margin: 1 })
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch(() => {
        if (active) setSrc("");
      });
    return () => {
      active = false;
    };
  }, [text, size]);

  if (!src) {
    return (
      <div
        className="grid place-items-center rounded-xl bg-white text-xs text-slate-400"
        style={{ width: size, height: size }}
      >
        產生中…
      </div>
    );
  }
  return <img src={src} width={size} height={size} alt="加入房間 QR Code" className="rounded-xl" />;
}
```

- [ ] **Step 2: 驗證**

Run: `npm run build && npm run lint`
Expected: 皆通過。

- [ ] **Step 3: Commit**

```bash
git add src/pages/desire-list/QrCode.jsx
git commit -m "feat(desire-list): add QrCode component"
```

---

## Task 8: 主元件 DesireList.jsx（取代佔位、完整視圖）

**Files:**

- Modify: `src/pages/DesireList.jsx`

說明：以 C 方案視覺實作所有視圖。開場依 `location.hash` 的 `join` 參數決定是否進入玩家加入流程。配色：emerald（綠）為主、amber（金）為輔，經文卡用 emerald 深底白字。

- [ ] **Step 1: 取得 join 參數的小工具與外層框架**

把 `src/pages/DesireList.jsx` 全部改為以下內容：

```jsx
import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, HeartHandshake, Users, QrCode as QrIcon, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  STAGES,
  CATEGORIES,
  APP_NAME,
  SCRIPTURE,
  SCRIPTURE_REF,
  discussion,
} from "./desire-list/data.js";
import {
  stageCounts,
  statsForSelections,
  stageCategoryPercents,
  personalAnalysis,
} from "./desire-list/logic.js";
import { usePeerRoom, buildJoinUrl } from "./desire-list/usePeerRoom.js";
import QrCode from "./desire-list/QrCode.jsx";

// 從目前 hash 的 query 取出 join 房間 id（hash 形如 #/desire-list?join=ABC）。
function readJoinParam() {
  const hash = window.location.hash || "";
  const qIndex = hash.indexOf("?");
  if (qIndex === -1) return "";
  return new URLSearchParams(hash.slice(qIndex + 1)).get("join") || "";
}

function Shell({ onBack, children }) {
  return (
    <main className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-amber-50 p-3 text-slate-900 sm:p-4 md:p-8">
      <div className="mx-auto max-w-4xl space-y-4 md:space-y-6">
        <header className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {onBack && (
              <Button variant="outline" onClick={onBack} className="rounded-full">
                <ArrowLeft className="mr-1 h-4 w-4" /> 返回首頁
              </Button>
            )}
            <span className="inline-flex items-center gap-2 rounded-full border bg-white px-3 py-1 text-xs text-slate-600 shadow-sm sm:text-sm">
              <HeartHandshake className="h-4 w-4 text-emerald-600" /> 八福互動 · 多人連線
            </span>
          </div>
          <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl">
            {APP_NAME}
          </h1>
        </header>
        {children}
        <footer className="pt-2 text-center text-xs text-slate-400">
          {SCRIPTURE} — {SCRIPTURE_REF}
        </footer>
      </div>
    </main>
  );
}

// 經文卡（emerald 深底）。
function Scripture({ children = SCRIPTURE, ref = SCRIPTURE_REF }) {
  return (
    <Card className="rounded-3xl border-0 bg-emerald-700 text-white shadow-sm">
      <CardContent className="space-y-2 p-5 leading-loose md:p-6">
        <p>「{children}」</p>
        <p className="text-sm text-emerald-100/80">{ref}</p>
      </CardContent>
    </Card>
  );
}

export default function DesireList({ onBack }) {
  const room = usePeerRoom();
  const [joinHostId] = useState(readJoinParam);
  const [hasStarted, setHasStarted] = useState(false); // 是否已選定 host/player 角色

  // 若網址帶 join 參數，直接進入玩家加入畫面。
  useEffect(() => {
    if (joinHostId && !hasStarted) setHasStarted(true);
  }, [joinHostId, hasStarted]);

  if (!hasStarted && !joinHostId) {
    return (
      <Shell onBack={onBack}>
        <Landing onHost={() => setHasStarted(true)} room={room} />
      </Shell>
    );
  }

  // 已選擇角色或帶 join：依 role 與 phase 呈現。
  if (room.role === "host") {
    return (
      <Shell onBack={onBack}>
        <HostView room={room} onBack={onBack} />
      </Shell>
    );
  }

  // 玩家（含尚未送出 join 表單）。
  return (
    <Shell onBack={onBack}>
      <PlayerView room={room} joinHostId={joinHostId} onBack={onBack} />
    </Shell>
  );
}
```

- [ ] **Step 2: Landing（首頁兩個入口）與 host 啟動**

在 `DesireList.jsx` 檔案內（`export default` 之外）新增：

```jsx
function Landing({ onHost, room }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="rounded-3xl border-0 shadow-sm">
        <CardContent className="space-y-3 p-6">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <Users className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold">建立主持人房間</h2>
          <p className="text-sm text-slate-600">
            產生房間 QR Code，玩家用手機掃描加入。主持人本身也會列入填答者。
          </p>
          <Button
            className="w-full rounded-2xl"
            onClick={() => {
              room.setupHost("主持人");
              onHost();
            }}
          >
            建立房間
          </Button>
        </CardContent>
      </Card>
      <Card className="rounded-3xl border-0 shadow-sm">
        <CardContent className="space-y-3 p-6">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <QrIcon className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold">輸入代碼加入</h2>
          <p className="text-sm text-slate-600">
            若已有主持人提供的連線代碼，可直接輸入加入；或掃描主持人畫面的 QR Code。
          </p>
          <JoinByCode room={room} />
        </CardContent>
      </Card>
    </div>
  );
}

function JoinByCode({ room }) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  return (
    <div className="space-y-2">
      <input
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="主持人連線代碼"
        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
      />
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="你的暱稱"
        maxLength={16}
        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
      />
      <Button
        variant="outline"
        className="w-full rounded-2xl"
        disabled={!code.trim() || !name.trim()}
        onClick={() => room.joinRoom(code.trim(), name.trim())}
      >
        加入房間
      </Button>
    </div>
  );
}
```

- [ ] **Step 3: HostView（lobby / playing / reveal / result）**

新增：

```jsx
function HostView({ room }) {
  if (room.phase === "lobby") return <HostLobby room={room} />;
  if (room.phase === "playing") return <HostPlaying room={room} />;
  if (room.phase === "reveal") return <HostReveal room={room} />;
  return <HostResult room={room} />;
}

function HostLobby({ room }) {
  const players = Object.values(room.players);
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_320px]">
      <Card className="rounded-3xl border-0 shadow-sm">
        <CardContent className="space-y-4 p-6">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-emerald-600">
              主持人模式 · 也是填答者
            </span>
            <h2 className="text-xl font-bold">建立遊戲房間</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-slate-600">
              主持人暱稱
              <input
                defaultValue={room.nickname}
                maxLength={16}
                onChange={(e) => room.setHostNickname(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900"
              />
            </label>
            <label className="text-sm text-slate-600">
              每階段可選項目數
              <select
                defaultValue={String(room.config.pickCount)}
                onChange={(e) => room.updateConfig({ pickCount: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900"
              >
                <option value="3">3 項</option>
                <option value="4">4 項</option>
                <option value="5">5 項（預設）</option>
                <option value="6">6 項</option>
              </select>
            </label>
          </div>
          {room.error && (
            <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-600">{room.error}</div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button className="rounded-2xl" onClick={room.startGame}>
              開始三階段旅程
            </Button>
            <Button variant="outline" className="rounded-2xl" onClick={room.addDemoPlayers}>
              加入示範玩家
            </Button>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold">參與者（{players.length}）</h3>
            <div className="flex flex-wrap gap-2">
              {players.map((p) => (
                <span
                  key={p.id}
                  className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700"
                >
                  {p.nickname}
                  {p.isHost ? "（主持人）" : ""}
                </span>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
      <Card className="rounded-3xl border-0 shadow-sm">
        <CardContent className="space-y-3 p-6 text-center">
          <h3 className="text-sm font-semibold">掃描加入</h3>
          <div className="mx-auto w-fit">
            <QrCode text={buildJoinUrl(room.hostId)} size={150} />
          </div>
          <div className="text-xs text-slate-500">房間識別碼</div>
          <div className="text-2xl font-bold tracking-widest text-emerald-700">
            {room.roomCode || "連線中…"}
          </div>
          <p className="text-xs text-slate-500">
            手機須能開啟同一個已部署的網址；本機可用示範玩家測試完整流程。
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 4: HostPlaying（主持人作答 + 進度 + 控制）**

新增：

```jsx
function ChoiceGrid({ stage, selected, pickCount, onToggle }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {Array.from({ length: pickCount }, (_, i) => (
          <span
            key={i}
            className={`grid h-9 w-9 place-items-center rounded-full text-sm font-bold ${
              selected[i]
                ? "bg-emerald-600 text-white"
                : "border-2 border-dashed border-slate-300 text-slate-400"
            }`}
          >
            {selected[i] ? "✓" : i + 1}
          </span>
        ))}
        <span className="text-sm text-slate-500">
          {selected.length} / {pickCount}
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {stage.choices.map((c) => {
          const isSel = selected.includes(c[0]);
          return (
            <button
              key={c[0]}
              onClick={() => onToggle(c[0])}
              className={`rounded-2xl border p-4 text-left transition ${
                isSel
                  ? "border-emerald-500 bg-emerald-50"
                  : "border-slate-200 bg-white hover:border-emerald-300"
              }`}
            >
              <span className="block font-semibold">{c[1]}</span>
              <span className="mt-1 block text-xs text-slate-500">{c[2]}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function HostPlaying({ room }) {
  const stage = STAGES[room.stageIndex];
  const players = Object.values(room.players);
  const done = players.filter((p) => p.selections[stage.id]).length;
  const selected = room.mySelections[stage.id] || [];
  const hostDone = !!room.players[room.hostPlayerId]?.selections[stage.id];
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_300px]">
      <Card className="rounded-3xl border-0 shadow-sm">
        <CardContent className="space-y-4 p-6">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-emerald-600">
              {stage.label} · {stage.title}
            </span>
            <h2 className="text-xl font-bold">{stage.question}</h2>
            <p className="mt-1 text-sm text-slate-600">{stage.intro}</p>
          </div>
          {hostDone ? (
            <div className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800">
              你已完成本階段填答。請等待其他參與者完成，或在適當時機公布匿名統計。
            </div>
          ) : (
            <>
              <ChoiceGrid
                stage={stage}
                selected={selected}
                pickCount={room.config.pickCount}
                onToggle={room.toggleHostChoice}
              />
              <Button
                className="rounded-2xl"
                disabled={selected.length !== room.config.pickCount}
                onClick={room.submitHostChoice}
              >
                提交我的選擇
              </Button>
            </>
          )}
        </CardContent>
      </Card>
      <Card className="rounded-3xl border-0 shadow-sm">
        <CardContent className="space-y-3 p-6">
          <h3 className="text-sm font-semibold">
            全體作答進度 {done} / {players.length}
          </h3>
          <div className="flex flex-wrap gap-2">
            {players.map((p) => (
              <span
                key={p.id}
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  p.selections[stage.id]
                    ? "bg-amber-100 text-amber-700"
                    : "bg-emerald-100 text-emerald-700"
                }`}
              >
                {p.nickname} {p.selections[stage.id] ? "✓" : ""}
              </span>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <Button className="rounded-2xl" disabled={done === 0} onClick={room.reveal}>
              公布本階段統計
            </Button>
            {room.isDemo && (
              <Button variant="outline" className="rounded-2xl" onClick={room.fillDemoSelections}>
                示範玩家自動作答
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 5: HostReveal（匿名統計）與 HostResult（最終分析）**

新增：

```jsx
function HostReveal({ room }) {
  const stage = STAGES[room.stageIndex];
  const counts = stageCounts(stage, room.players);
  const total = Object.keys(room.players).length || 1;
  const ranked = stage.choices
    .slice()
    .sort((a, b) => counts[b[0]] - counts[a[0]])
    .slice(0, 10);
  const isLast = room.stageIndex >= STAGES.length - 1;
  return (
    <div className="space-y-4">
      <Card className="rounded-3xl border-0 shadow-sm">
        <CardContent className="space-y-3 p-6">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-emerald-600">
              匿名統計 · {stage.title}
            </span>
            <h2 className="text-xl font-bold">大家將位置留給了什麼？</h2>
          </div>
          {ranked.map((c) => (
            <div key={c[0]} className="flex items-center gap-3">
              <div className="w-28 shrink-0 text-sm font-semibold">{c[1]}</div>
              <div className="flex-1 overflow-hidden rounded-lg bg-slate-100">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(counts[c[0]] / total) * 100}%` }}
                  transition={{ duration: 0.8 }}
                  className="h-7 rounded-lg bg-emerald-600"
                />
              </div>
              <span className="w-6 text-right text-sm font-bold">{counts[c[0]]}</span>
            </div>
          ))}
          <Button className="rounded-2xl" onClick={room.advanceStage}>
            {isLast ? "查看最終分析" : "進入下一階段"}
          </Button>
        </CardContent>
      </Card>
      <Card className="rounded-3xl border-l-4 border-emerald-500 bg-emerald-50/50 shadow-sm">
        <CardContent className="space-y-1 p-6">
          <div className="font-semibold text-emerald-700">帶領討論</div>
          <p className="text-sm text-slate-700">{discussion(stage.id)}</p>
        </CardContent>
      </Card>
    </div>
  );
}

function CategoryBars({ totals, max }) {
  return (
    <div className="space-y-2">
      {Object.entries(CATEGORIES).map(([key, label]) => (
        <div key={key} className="flex items-center gap-3">
          <div className="w-20 shrink-0 text-right text-xs font-semibold">{label}</div>
          <div className="flex-1 overflow-hidden rounded-lg bg-slate-100">
            <div
              className="h-5 rounded-lg bg-emerald-600"
              style={{ width: `${(totals[key] / max) * 100}%` }}
            />
          </div>
          <span className="w-6 text-right text-xs font-bold">{totals[key]}</span>
        </div>
      ))}
    </div>
  );
}

function Timeline({ selections }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {STAGES.map((stage) => (
        <div key={stage.id} className="rounded-2xl border border-slate-200 bg-white p-4">
          <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
            {stage.title}
          </span>
          <ul className="mt-2 space-y-1">
            {(selections[stage.id] || []).map((id) => {
              const c = stage.choices.find((x) => x[0] === id);
              const faith = c && (c[3] === "faith" || c[3] === "righteousness");
              return (
                <li
                  key={id}
                  className={`rounded-lg px-2 py-1 text-xs ${
                    faith
                      ? "bg-emerald-100 font-semibold text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {c ? c[1] : id}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function HostResult({ room }) {
  const progress = stageCategoryPercents(room.players);
  const hostSelections = room.players[room.hostPlayerId]?.selections || {};
  const hostStats = statsForSelections(hostSelections);
  const max = STAGES.length * room.config.pickCount;
  return (
    <div className="space-y-4">
      <Card className="rounded-3xl border-0 shadow-sm">
        <CardContent className="space-y-4 p-6">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-emerald-600">
              全體匿名結果 · 含主持人填答
            </span>
            <h2 className="text-xl font-bold">我們的渴望如何改變？</h2>
            <p className="mt-1 text-sm text-slate-600">
              下列比例代表各階段所有被選項目中，屬於「信仰操練」或「行義與服事」的比例。
            </p>
          </div>
          {progress.map((r) => (
            <div key={r.stage.id} className="space-y-1">
              <h3 className="text-sm font-semibold">{r.stage.title}</h3>
              <div className="flex items-center gap-3">
                <span className="w-16 shrink-0 text-xs">信仰操練</span>
                <div className="flex-1 overflow-hidden rounded-lg bg-slate-100">
                  <div
                    className="h-5 rounded-lg bg-emerald-600"
                    style={{ width: `${(r.t.faith / r.selections) * 100}%` }}
                  />
                </div>
                <b className="w-10 text-right text-xs">
                  {Math.round((r.t.faith / r.selections) * 100)}%
                </b>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-16 shrink-0 text-xs">行義服事</span>
                <div className="flex-1 overflow-hidden rounded-lg bg-slate-100">
                  <div
                    className="h-5 rounded-lg bg-amber-500"
                    style={{ width: `${(r.t.righteousness / r.selections) * 100}%` }}
                  />
                </div>
                <b className="w-10 text-right text-xs">
                  {Math.round((r.t.righteousness / r.selections) * 100)}%
                </b>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
      <Scripture>
        人生會長大，渴望也會改變。當選擇越來越多時，我是否仍渴慕神與祂所喜悅的義？
      </Scripture>
      <Card className="rounded-3xl border-0 shadow-sm">
        <CardContent className="space-y-4 p-6">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-emerald-600">
              主持人的個人結果 · {room.nickname}
            </span>
            <h2 className="text-xl font-bold">你的渴望軌跡</h2>
          </div>
          <Timeline selections={hostSelections} />
          <h3 className="text-sm font-semibold">選擇分布</h3>
          <CategoryBars totals={hostStats.totals} max={max} />
          <div className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
            <Sparkles className="mr-1 inline h-4 w-4" />
            {personalAnalysis(hostStats)}
          </div>
          <Button
            variant="outline"
            className="rounded-2xl"
            onClick={() => window.location.reload()}
          >
            重新開始
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 6: PlayerView（join / lobby / playing / submitted / wait / result）**

新增：

```jsx
function Waiting({ title, text }) {
  return (
    <Card className="mx-auto max-w-md rounded-3xl border-0 shadow-sm">
      <CardContent className="space-y-3 p-8 text-center">
        <div className="mx-auto h-12 w-12 animate-pulse rounded-full bg-emerald-200" />
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="text-sm text-slate-600">{text}</p>
      </CardContent>
    </Card>
  );
}

function PlayerJoinForm({ room, joinHostId }) {
  const [name, setName] = useState("");
  return (
    <Card className="mx-auto max-w-md rounded-3xl border-0 shadow-sm">
      <CardContent className="space-y-3 p-6">
        <span className="text-xs font-medium uppercase tracking-wider text-emerald-600">
          玩家加入
        </span>
        <h2 className="text-xl font-bold">加入人生旅程</h2>
        <p className="text-sm text-slate-600">
          輸入暱稱後等待主持人開始。你的個人選擇會在最後回到自己的裝置上分析。
        </p>
        {room.error && (
          <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-600">{room.error}</div>
        )}
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={16}
          placeholder="例如：小恩"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />
        <Button
          className="w-full rounded-2xl"
          disabled={!name.trim()}
          onClick={() => room.joinRoom(joinHostId, name.trim())}
        >
          加入房間
        </Button>
      </CardContent>
    </Card>
  );
}

function PlayerChoiceScreen({ room }) {
  const stage = STAGES[room.stageIndex];
  const selected = room.mySelections[stage.id] || [];
  return (
    <Card className="rounded-3xl border-0 shadow-sm">
      <CardContent className="space-y-4 p-6">
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-emerald-600">
            {stage.label} · {stage.title}
          </span>
          <h2 className="text-xl font-bold">{stage.question}</h2>
          <p className="mt-1 text-sm text-slate-600">{stage.intro}</p>
        </div>
        <ChoiceGrid
          stage={stage}
          selected={selected}
          pickCount={room.config.pickCount}
          onToggle={room.togglePlayerChoice}
        />
        <Button
          className="rounded-2xl"
          disabled={selected.length !== room.config.pickCount}
          onClick={room.submitPlayerChoice}
        >
          確認這階段的選擇
        </Button>
        <p className="text-xs text-slate-400">確認後無法修改。</p>
      </CardContent>
    </Card>
  );
}

function PlayerResult({ room }) {
  const stats = statsForSelections(room.mySelections);
  const max = STAGES.length * room.config.pickCount;
  return (
    <div className="space-y-4">
      <Card className="rounded-3xl border-0 shadow-sm">
        <CardContent className="space-y-4 p-6">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-emerald-600">
              {room.nickname} 的個人結果
            </span>
            <h2 className="text-xl font-bold">你的渴望軌跡</h2>
          </div>
          <Timeline selections={room.mySelections} />
          <h3 className="text-sm font-semibold">選擇分布</h3>
          <CategoryBars totals={stats.totals} max={max} />
          <div className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
            <Sparkles className="mr-1 inline h-4 w-4" />
            {personalAnalysis(stats)}
          </div>
        </CardContent>
      </Card>
      <Scripture>如果現在是你真實的人生，你希望哪一項永遠不要從你的選擇中消失？</Scripture>
    </div>
  );
}

function PlayerView({ room, joinHostId }) {
  // 尚未送出 join 表單（role 還沒設定為 player）。
  if (room.role !== "player") return <PlayerJoinForm room={room} joinHostId={joinHostId} />;
  if (room.phase === "lobby") return <Waiting title="已加入房間" text="等待主持人開始遊戲。" />;
  if (room.phase === "playing") return <PlayerChoiceScreen room={room} />;
  if (room.phase === "submitted")
    return <Waiting title="已提交選擇" text="等待所有玩家完成這個人生階段。" />;
  if (room.phase === "wait")
    return <Waiting title="本階段已完成" text="主持人正在公布匿名統計。" />;
  if (room.phase === "result") return <PlayerResult room={room} />;
  return <Waiting title="請稍候" text="主持人正在整理匿名統計。" />;
}
```

- [ ] **Step 7: 驗證 build 與 lint**

Run: `npm run build && npm run lint`
Expected: 皆通過。若 oxlint 對 `Scripture` 的 `ref` prop 命名有疑慮（React 保留字），將 prop 改名為 `cite`（同步改用處）。

- [ ] **Step 8: 手動瀏覽器驗證（單機 demo 流程）**

Run: `npm run dev`，瀏覽器開 `http://localhost:5173/#/desire-list`
逐項確認：

1. 看到 Landing 兩張卡片。
2. 點「建立房間」→ 進入 HostLobby，房間碼出現（可能需數秒等 PeerJS open），QR Code 顯示。
3. 點「加入示範玩家」→ 出現 8 位示範玩家 chip。
4. 點「開始三階段旅程」→ 進入 HostPlaying，主持人可點選 5 項並「提交我的選擇」。
5. 點「示範玩家自動作答」→ 進度變為全部完成。
6. 點「公布本階段統計」→ 看到長條圖與帶領討論；點「進入下一階段」。
7. 重複到第三階段後點「查看最終分析」→ 看到三階段信仰/行義比例、主持人個人軌跡與分析文字。
8. 點「重新開始」→ 回到 Landing。
   Expected: 以上流程順暢、無 console 錯誤。

- [ ] **Step 9: Commit**

```bash
git add src/pages/DesireList.jsx
git commit -m "feat(desire-list): implement full game views (host + player)"
```

---

## Task 9: README 更新

**Files:**

- Modify: `README.md`

- [ ] **Step 1: 更新備註段落**

把 README 結尾「備註」段中提到「尚未加入後端、登入、資料儲存或多人模式」的句子調整為反映新增的多人遊戲，例如將該句改為：

```md
目前這版是可玩的 prototype，多數遊戲為單機課堂模式；「渴望清單：人生三階段」為多人連線遊戲（PeerJS 點對點，需部署為公開 HTTPS 網址才能讓手機掃 QR 加入，本機可用示範玩家測試）。尚未加入後端、登入與跨場次資料儲存。
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: note desire-list multiplayer game in README"
```

---

## Task 10: 全案驗證

- [ ] **Step 1: 測試 + build + lint 全綠**

Run:

```bash
npm run test && npm run build && npm run lint
```

Expected: 測試通過、build 成功、lint 無錯誤。

- [ ] **Step 2: 首頁卡片確認**

Run: `npm run dev`，開 `http://localhost:5173/`
Expected: 首頁出現第六張卡片「渴望清單」，點「開始遊玩」可進入遊戲；其餘五個遊戲仍正常。

- [ ] **Step 3:（可選）真連線冒煙測試**

若已部署到 GitHub Pages：主持人開房取得 QR，用手機掃描 → 應進入玩家加入表單 → 輸入暱稱加入 → 主持人 roster 出現該玩家 → 走完一階段確認即時進度與最終玩家端個人結果。

---

## Self-Review 對照

- **連線架構（B）**：Task 6 usePeerRoom 完整移植 host/player 訊息協定（join/joined/stage/submit/accepted/wait/result）與斷線移除 ✓
- **視覺（C）**：Task 8 全用 Tailwind + Card/Button，emerald/amber 主色、emerald 經文卡 ✓
- **npm 套件（A）**：Task 1 安裝 peerjs + qrcode；Task 7 用 qrcode 套件 ✓
- **路由與 join 參數**：Task 4 去 query 查表；Task 8 `readJoinParam` 解析 ✓
- **內容 1:1**：Task 2 data.js 完整移植；Task 8 重用同一份資料 ✓
- **示範玩家**：Task 6 addDemoPlayers/fillDemoSelections；Task 8 顯示按鈕 ✓
- **首頁卡片**：Task 5 ✓
- **README**：Task 9 ✓
- **純邏輯測試**：Task 3 node:test 涵蓋 stageCounts/statsForSelections/aggregateByCategory/stageCategoryPercents/personalAnalysis ✓
- 型別/命名一致性：`room.*` 介面在 Task 6 定義、Task 8 一致使用；`buildJoinUrl`、`readJoinParam`、`ChoiceGrid`、`Timeline`、`CategoryBars`、`Scripture` 名稱一致 ✓

```

```
