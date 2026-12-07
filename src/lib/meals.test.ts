import { test } from "node:test";
import assert from "node:assert/strict";
import { fallbackIdeas, parseIdeas, parseIngredients, tableNutrients } from "./meals.ts";

test("ingredients are split, cleaned, de-duplicated and capped", () => {
  assert.deepEqual(parseIngredients(" Eggs, oats\nEGGS; <b>dates</b> "), ["eggs", "oats", "bdatesb"]);
  assert.equal(parseIngredients(Array.from({ length: 30 }, (_, i) => `x${i}`).join(",")).length, 12);
});

test("fallback gives three distinct ideas and is repeatable", () => {
  const ideas = fallbackIdeas(["eggs", "oats", "cucumber", "zaatar"], "suhoor");
  assert.equal(new Set(ideas.map((i) => i.title)).size, 3);
  assert.match(ideas[0].why, /protein \(eggs\).*slow-release carbs \(oats\)/);
  assert.deepEqual(ideas, fallbackIdeas(["eggs", "oats", "cucumber", "zaatar"], "suhoor"));
});

test("fallback copes with ingredients it does not know", () => {
  const ideas = fallbackIdeas(["mystery sauce"], "iftar");
  assert.deepEqual(ideas[0].uses, ["mystery sauce"]);
  assert.match(ideas[0].why, /don't know/);
});

test("nutrients match whole words only", () => {
  assert.equal(tableNutrients("2 eggs")?.protein, 12.6);
  assert.equal(tableNutrients("eggplant"), undefined);
});

test("model replies are accepted only in the expected shape", () => {
  const idea = { title: "A", uses: ["eggs"], how: "Cook.", why: "Protein." };
  const reply = "```json\n" + JSON.stringify({ ideas: [idea, idea] }) + "\n```";
  assert.equal(parseIdeas(reply)?.length, 2);
  for (const bad of ["sorry, no", "{}", '{"ideas":[]}', '{"ideas":[{"title":1},{"title":2}]}', '{"ideas":"x"}']) {
    assert.equal(parseIdeas(bad), null, bad);
  }
});
