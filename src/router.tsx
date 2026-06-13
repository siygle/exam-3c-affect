import {
  createHashHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  useNavigate,
} from "@tanstack/react-router";
import Home from "./pages/Home.tsx";
import TimePlannerGame from "./pages/TimePlannerGame.tsx";
import InfiniteScrollTrap from "./pages/InfiniteScrollTrap.tsx";
import AttentionGame from "./pages/AttentionGame.tsx";
import LLMJourney from "./pages/LLMJourney.tsx";
import TraceMe from "./pages/TraceMe.tsx";

const rootRoute = createRootRoute({
  component: Outlet,
});

// 每個遊戲頁仍維持原本的 { onBack } 介面；這裡用 router 的 navigate 接回首頁，
// 讓大型頁面檔案不必改動內部邏輯。
function useGoHome() {
  const navigate = useNavigate();
  return () => navigate({ to: "/" });
}

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: Home,
});

const timePlannerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/time-planner",
  component: () => <TimePlannerGame onBack={useGoHome()} />,
});

const scrollTrapRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/scroll-trap",
  component: () => <InfiniteScrollTrap onBack={useGoHome()} />,
});

const attentionGameRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/attention-game",
  component: () => <AttentionGame onBack={useGoHome()} />,
});

const llmJourneyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/llm-journey",
  component: () => <LLMJourney onBack={useGoHome()} />,
});

const traceMeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/trace-me",
  component: () => <TraceMe onBack={useGoHome()} />,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  timePlannerRoute,
  scrollTrapRoute,
  attentionGameRoute,
  llmJourneyRoute,
  traceMeRoute,
]);

export const router = createRouter({
  routeTree,
  history: createHashHistory(),
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
