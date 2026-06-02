import React, { useEffect, useState } from "react";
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
function Scripture({ children = SCRIPTURE, cite = SCRIPTURE_REF }) {
  return (
    <Card className="rounded-3xl border-0 bg-emerald-700 text-white shadow-sm">
      <CardContent className="space-y-2 p-5 leading-loose md:p-6">
        <p>「{children}」</p>
        <p className="text-sm text-emerald-100/80">{cite}</p>
      </CardContent>
    </Card>
  );
}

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

function Waiting({ title, text, error }) {
  return (
    <Card className="mx-auto max-w-md rounded-3xl border-0 shadow-sm">
      <CardContent className="space-y-3 p-8 text-center">
        <div className="mx-auto h-12 w-12 animate-pulse rounded-full bg-emerald-200" />
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="text-sm text-slate-600">{text}</p>
        {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-600">{error}</p>}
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
  if (room.phase === "lobby")
    return <Waiting title="已加入房間" text="等待主持人開始遊戲。" error={room.error} />;
  if (room.phase === "playing") return <PlayerChoiceScreen room={room} />;
  if (room.phase === "submitted")
    return <Waiting title="已提交選擇" text="等待所有玩家完成這個人生階段。" error={room.error} />;
  if (room.phase === "wait")
    return <Waiting title="本階段已完成" text="主持人正在公布匿名統計。" error={room.error} />;
  if (room.phase === "result") return <PlayerResult room={room} />;
  return <Waiting title="請稍候" text="主持人正在整理匿名統計。" error={room.error} />;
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
        <HostView room={room} />
      </Shell>
    );
  }

  // 玩家（含尚未送出 join 表單）。
  return (
    <Shell onBack={onBack}>
      <PlayerView room={room} joinHostId={joinHostId} />
    </Shell>
  );
}
