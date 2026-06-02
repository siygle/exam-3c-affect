# 渴望清單：人生三階段（desire-list）— 設計文件

日期：2026-06-02
狀態：已確認，待寫實作計畫

## 背景與目標

在現有的「3C 與生活節奏小遊戲」站台中新增第六個遊戲——**渴望清單：人生三階段**（飢渴慕義 / 八福主題）。

來源原型：`.context/attachments/Qk4Brl/preview.html`，一個獨立的 PeerJS 點對點多人網頁。本案要把它整合進目前的 React + Vite + Tailwind 專案，並維持與其他遊戲一致的整合方式（每個遊戲是一個 page component、在 `App.jsx` 與 `Home.jsx` 註冊）。

遊戲核心體驗：玩家走過「學生 → 青年 → 成人」三個人生階段，每階段只能從逐漸增加的人生追求中保留有限選項（預設 5 項）；最後每人在自己裝置上看到個人的「渴望軌跡」反思，並可看到全體匿名統計中「信仰操練 / 行義服事」比例隨人生階段的變化。

## 已確認的關鍵決定

1. **連線架構：完整 PeerJS 多人連線（B）**
   - 主持人開房間、產生房間碼 + QR Code；玩家用手機掃 QR 加入。
   - 每人在自己手機上獨立作答，答案即時傳回主持人彙整；最後每人在自己裝置看到個人結果。
   - 主持人本身也是填答者（沿用 preview）。
2. **視覺風格：折衷（C）** — 沿用網站 Tailwind 結構與 `Card`/`Button` 元件，但保留 preview 的綠/金主色與經文卡片作為此遊戲識別。
3. **相依套件：npm 打包（A）** — 新增 `peerjs` 與 `qrcode` 套件，不使用 CDN。

## 部署相容性

- 透過 `.github/workflows/deploy.yml` 部署到 GitHub Pages，base 路徑 `/exam-3c-affect/`（線上網址約 `https://siygle.github.io/exam-3c-affect/`）。
- PeerJS 不需自架後端：靜態頁由 GitHub Pages 以 HTTPS 提供，牽線用 PeerJS 官方公用 broker，資料走 WebRTC 點對點。故 GitHub Pages 與本案完全相容。
- WebRTC 需 HTTPS：手機連線請用線上部署版；本機開發用「示範玩家」測試完整流程。

## 路由與註冊

- 新路由 id：`desire-list`，加入 `App.jsx` 的 `ROUTES` 與 `Home.jsx` 的 `GAMES`。
- **調整 `App.jsx`**：目前 `ROUTES[route]` 以整段 hash 查表；加入連結為 `#/desire-list?join=<房間ID>`，會查不到。改為先取純路徑：`const path = route.split("?")[0]`，再 `ROUTES[path]`。其餘遊戲不受影響。
- `DesireList` 自行從 `location.hash` 的 query 解析 `join` 參數（用 `URLSearchParams`），用以進入玩家加入流程。
- 加入連結由 `location.href` 動態組出，確保含 base 路徑與 hash 都正確。

## 檔案結構（沿用 scroll-trap 子資料夾慣例）

```
src/pages/DesireList.jsx          主元件，依 state 切換 首頁/主持人/玩家 視圖
src/pages/desire-list/
  data.js                         stages、choices、categories、設定預設值、討論/分析文案
  usePeerRoom.js                  封裝 PeerJS 連線邏輯（host 開房 / player 加入 / 收發訊息）
  QrCode.jsx                      用 qrcode 套件把加入連結畫成 <img>
```

視圖狀態（lobby / playing / reveal / result / join / waiting）以 DesireList 內的子函式或小元件呈現；單檔過大時再拆。

## 狀態管理（命令式 → React）

- preview 使用可變 `state` 物件 + 手動 `render()`。改寫為：
  - **影響畫面的資料**（players、phase、stageIndex、mySelections、config、roomCode、error）→ `useReducer` 或 `useState`。
  - **非畫面的連線物件**（`peer` 實例、`connections` Map）→ `useRef`，避免重渲染。
- `usePeerRoom` hook 對外回傳：`role`、`players`、`phase`、`stageIndex`、`config`、`roomCode`、`error` 與操作函式（`setupHost`、`joinRoom`、`submit`、`broadcastStage`、`reveal`、`advanceStage` 等）。網路邏輯集中於此，視圖只負責呈現。
- 訊息協定沿用 preview：`join` / `joined` / `stage` / `submit` / `accepted` / `wait` / `result`。
- 斷線處理沿用 preview：`conn.on('close')` 時從 roster 移除該玩家。

## 內容（與 preview 1:1 保留）

- 三個階段、所有選項、五大分類、經文、討論題、個人分析文案全部原樣搬至 `data.js`，文字不改。
- 設定預設值：每階段選 5 項（可選 3/4/5/6）、階段結束顯示匿名統計、主持人也是填答者。
- 五大分類：個人擁有、成就認同、親密關係、信仰操練、行義與服事。
- 保留「加入示範玩家 / 示範玩家自動作答」，供本機無連線測試完整流程。

## 視覺（C 方案）

- **骨架**沿用其他遊戲：`min-h-screen` 漸層底、`max-w` 置中、`Card`/`CardContent`/`Button`、`framer-motion` 進場、左上「返回首頁」鈕（`onBack`）。
- **識別色**：preview 綠/金對應 Tailwind `emerald`（綠）+ `amber`（金）。
  - 經文卡 → emerald 深底白字 Card。
  - 已選選項、進度圓點、統計長條 → emerald 主色；徽章與第二強調 → amber。
- **重建為 Tailwind 元件**：選項格、選擇進度圓點、統計長條、人生軌跡 timeline（信仰/行義項目 emerald 高亮）、QR + 房間碼面板。
- **首頁卡片**：標題「渴望清單」、tagline 如「八福互動 · 多人連線」、icon 用 lucide `HeartHandshake` 或 `ListChecks`、accent `from-emerald-100 to-amber-100`、狀態 `live`。

## 相依套件

- `package.json` 新增 `peerjs` 與 `qrcode`。
- 更新 README 的「尚未加入多人模式」備註（此為站台第一個多人遊戲）。

## 風險與注意事項

- WebRTC 需 HTTPS → 線上玩請用部署版；本機以示範玩家測試。
- 公用 PeerJS broker 偶有限流，課堂規模（十幾二十人）通常夠用；必要時未來可自架 broker。
- 玩家斷線即從 roster 移除。

## 非目標（YAGNI）

- 不做後端、登入、資料儲存、跨場次保存。
- 不自架 PeerJS broker（先用公用）。
- 不改動其他既有遊戲（除 `App.jsx` 路由解析的必要小調整）。
