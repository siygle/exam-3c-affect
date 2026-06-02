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
