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
