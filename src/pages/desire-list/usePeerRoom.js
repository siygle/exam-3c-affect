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
  const [phase, setPhase] = useState("lobby"); // lobby|playing|reveal|result|submitted|wait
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

  // 與畫面 state 同步的 ref，供連線回呼讀取最新值。
  const configRef = useRef(config);
  const phaseRef = useRef(phase);
  const stageIndexRef = useRef(stageIndex);
  const playersRef = useRef(players);
  const mySelectionsRef = useRef(mySelections);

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
  const setMySelectionsSync = useCallback((next) => {
    setMySelections((prev) => {
      const v = typeof next === "function" ? next(prev) : next;
      mySelectionsRef.current = v;
      return v;
    });
  }, []);

  // --- 主持人 ---
  const handleHostMessage = useCallback(
    (conn, data) => {
      if (!data || !data.type) return;
      if (data.type === "join") {
        const id = data.playerId;
        connsRef.current.set(id, conn);
        setPlayersSync((prev) => ({
          ...prev,
          [id]: { id, nickname: String(data.nickname || "玩家").slice(0, 16), selections: {} },
        }));
        // 用目前 ref 值回覆 joined。
        conn.send({
          type: "joined",
          config: configRef.current,
          phase: phaseRef.current,
          stageIndex: stageIndexRef.current,
        });
      } else if (data.type === "submit") {
        if (phaseRef.current !== "playing") return;
        const stage = STAGES[stageIndexRef.current];
        const valid = new Set(stage.choices.map((c) => c[0]));
        const chosen = (data.choices || [])
          .filter((id) => valid.has(id))
          .slice(0, configRef.current.pickCount);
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
    },
    [setPlayersSync],
  );

  const removePlayerByConn = useCallback(
    (conn) => {
      let removedId = null;
      connsRef.current.forEach((c, id) => {
        if (c === conn) removedId = id;
      });
      if (removedId) {
        connsRef.current.delete(removedId);
        setPlayersSync((prev) => {
          const next = { ...prev };
          delete next[removedId];
          return next;
        });
      }
    },
    [setPlayersSync],
  );

  const setupHost = useCallback(
    (hostNickname) => {
      if (peerRef.current) peerRef.current.destroy();
      const name = hostNickname?.trim() || "主持人";
      setRole("host");
      setPhaseSync("lobby");
      setError("");
      setNickname(name);
      meIdRef.current = HOST_PLAYER_ID;
      setPlayersSync({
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
    },
    [handleHostMessage, removePlayerByConn, setPhaseSync, setPlayersSync],
  );

  const broadcast = useCallback((msg) => {
    connsRef.current.forEach((c) => {
      if (c.open) c.send(msg);
    });
  }, []);

  const updateConfig = useCallback(
    (patch) => setConfigSync((c) => ({ ...c, ...patch })),
    [setConfigSync],
  );

  const setHostNickname = useCallback(
    (name) => {
      const n = name.trim() || "主持人";
      setNickname(n);
      setPlayersSync((prev) => ({
        ...prev,
        [HOST_PLAYER_ID]: { ...prev[HOST_PLAYER_ID], nickname: n },
      }));
    },
    [setPlayersSync],
  );

  const addDemoPlayers = useCallback(() => {
    const names = ["小恩", "立晴", "阿哲", "恩祈", "宇凡", "安安", "以琳", "家豪"];
    setPlayersSync((prev) => {
      const next = { ...prev };
      names.forEach((n, i) => {
        const id = "demo-" + i;
        if (!next[id]) next[id] = { id, nickname: n, selections: {}, demo: true };
      });
      return next;
    });
    setIsDemo(true);
  }, [setPlayersSync]);

  const startGame = useCallback(() => {
    setStageIndexSync(0);
    setPhaseSync("playing");
    broadcast({ type: "stage", stageIndex: 0, config: configRef.current });
  }, [broadcast, setPhaseSync, setStageIndexSync]);

  // 主持人在自己畫面切換選項。
  const toggleHostChoice = useCallback(
    (id) => {
      const stageId = STAGES[stageIndexRef.current].id;
      const pickCount = configRef.current.pickCount;
      setMySelectionsSync((prev) => {
        let sel = prev[stageId] || [];
        if (sel.includes(id)) sel = sel.filter((x) => x !== id);
        else if (sel.length < pickCount) sel = [...sel, id];
        return { ...prev, [stageId]: sel };
      });
    },
    [setMySelectionsSync],
  );

  const submitHostChoice = useCallback(() => {
    const stage = STAGES[stageIndexRef.current];
    const sel = mySelectionsRef.current[stage.id] || [];
    if (sel.length === configRef.current.pickCount) {
      setPlayersSync((prev) => ({
        ...prev,
        [HOST_PLAYER_ID]: {
          ...prev[HOST_PLAYER_ID],
          selections: { ...prev[HOST_PLAYER_ID].selections, [stage.id]: [...sel] },
        },
      }));
    }
  }, [setPlayersSync]);

  const fillDemoSelections = useCallback(() => {
    const stage = STAGES[stageIndexRef.current];
    const pickCount = configRef.current.pickCount;
    setPlayersSync((prev) => {
      const next = { ...prev };
      Object.values(next)
        .filter((p) => p.demo)
        .forEach((p, idx) => {
          next[p.id] = {
            ...p,
            selections: { ...p.selections, [stage.id]: demoPattern(stage.id, idx, pickCount) },
          };
        });
      return next;
    });
  }, [setPlayersSync]);

  const reveal = useCallback(() => {
    setPhaseSync("reveal");
    broadcast({ type: "wait", text: "主持人正在公布匿名統計" });
  }, [broadcast, setPhaseSync]);

  const advanceStage = useCallback(() => {
    const si = stageIndexRef.current;
    if (si < STAGES.length - 1) {
      const nextIdx = si + 1;
      setStageIndexSync(nextIdx);
      setPhaseSync("playing");
      broadcast({ type: "stage", stageIndex: nextIdx, config: configRef.current });
      return;
    }
    setPhaseSync("result");
    // 把各自的 selections 傳回各玩家裝置。
    connsRef.current.forEach((c, id) => {
      const p = playersRef.current[id];
      if (c.open && p) c.send({ type: "result", selections: p.selections });
    });
  }, [broadcast, setPhaseSync, setStageIndexSync]);

  // --- 玩家 ---
  const handlePlayerMessage = useCallback(
    (data) => {
      if (!data || !data.type) return;
      if (data.type === "joined") {
        setConfigSync(data.config);
        setStageIndexSync(data.stageIndex);
        if (data.phase === "playing") setPhaseSync("playing");
        else if (data.phase === "reveal" || data.phase === "result") setPhaseSync("wait");
        else setPhaseSync("lobby");
      } else if (data.type === "stage") {
        setConfigSync(data.config);
        setStageIndexSync(data.stageIndex);
        setPhaseSync("playing");
      } else if (data.type === "accepted") {
        setPhaseSync("submitted");
      } else if (data.type === "wait") {
        setPhaseSync("wait");
      } else if (data.type === "result") {
        setMySelectionsSync(data.selections || {});
        setPhaseSync("result");
      }
    },
    [setConfigSync, setMySelectionsSync, setPhaseSync, setStageIndexSync],
  );

  const joinRoom = useCallback(
    (targetHostId, playerNickname) => {
      if (peerRef.current) peerRef.current.destroy();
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
        conn.on("open", () =>
          conn.send({ type: "join", playerId: meIdRef.current, nickname: name }),
        );
        conn.on("data", handlePlayerMessage);
        conn.on("error", () => setError("無法連接主持人。"));
      });
      peer.on("error", (err) => setError("連線失敗：" + err.type));
      setPhaseSync("lobby");
    },
    [handlePlayerMessage, setPhaseSync],
  );

  // 玩家在自己裝置切換選項。
  const togglePlayerChoice = useCallback(
    (id) => {
      const stageId = STAGES[stageIndexRef.current].id;
      const pickCount = configRef.current.pickCount;
      setMySelectionsSync((prev) => {
        let sel = prev[stageId] || [];
        if (sel.includes(id)) sel = sel.filter((x) => x !== id);
        else if (sel.length < pickCount) sel = [...sel, id];
        return { ...prev, [stageId]: sel };
      });
    },
    [setMySelectionsSync],
  );

  const submitPlayerChoice = useCallback(() => {
    const stage = STAGES[stageIndexRef.current];
    const sel = mySelectionsRef.current[stage.id] || [];
    if (sel.length === configRef.current.pickCount && connRef.current && connRef.current.open) {
      connRef.current.send({ type: "submit", playerId: meIdRef.current, choices: sel });
    }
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
