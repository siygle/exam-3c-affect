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
