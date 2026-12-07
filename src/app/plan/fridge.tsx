"use client";

import { useState, type FormEvent } from "react";
import type { Idea, Meal, Nutrients } from "@/lib/meals";
import { button, choice, field } from "../ui";

type Result = { ideas: Idea[]; source: "ai" | "built-in"; nutrients: Nutrients[] };

const card = "rounded-2xl bg-raised p-4";
const grams = (v?: number) => (v === undefined ? "–" : `${Math.round(v)} g`);

export function Fridge({ fasting }: { fasting: boolean }) {
  const [text, setText] = useState("");
  const [meal, setMeal] = useState<Meal>("suhoor");
  const [state, setState] = useState<{ busy?: boolean; error?: string; result?: Result }>({});

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setState({ busy: true });
    try {
      const res = await fetch("/api/meals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ingredients: text, meal: fasting ? meal : "meal" }),
        signal: AbortSignal.timeout(25_000),
      });
      const body = await res.json();
      setState(res.ok ? { result: body } : { error: body.error });
    } catch {
      setState({ error: "Couldn’t get ideas. Check your connection and try again." });
    }
  }

  const { result } = state;

  return (
    <section aria-labelledby="fridge" className="flex flex-col gap-4">
      <form onSubmit={onSubmit} className={`${card} flex flex-col gap-3`}>
        <h2 id="fridge" className="text-lg font-semibold">
          What’s in your fridge?
        </h2>
        <label htmlFor="ingredients" className="text-sm text-muted">
          Ingredients, separated by commas
        </label>
        <textarea
          id="ingredients"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="eggs, oats, yogurt, dates, cucumber"
          rows={3}
          maxLength={600}
          required
          className={`${field} h-auto py-3`}
        />
        {fasting && (
          <fieldset className="grid grid-cols-2 gap-2">
            <legend className="sr-only">Which meal</legend>
            {(["suhoor", "iftar"] as const).map((m) => (
              <label key={m} className={choice}>
                <input type="radio" name="meal" className="accent-dawn" checked={meal === m} onChange={() => setMeal(m)} />
                {m === "suhoor" ? "Suhoor" : "Iftar"}
              </label>
            ))}
          </fieldset>
        )}
        <button type="submit" disabled={state.busy} className={button}>
          {state.busy ? "Thinking…" : "Get meal ideas"}
        </button>
        <p className="text-sm text-muted">Ingredient names may be sent to an AI service and to USDA. Don’t type personal details.</p>
      </form>

      <div aria-live="polite" className="flex flex-col gap-4">
        {state.error && <p className="text-warn">{state.error}</p>}
        {result && (
          <>
            <p className="text-sm text-muted">
              {result.source === "ai" ? "Ideas written by AI" : "Ideas from our built-in rules"}. Check them for allergies and your own needs.
            </p>
            {result.ideas.map((idea) => (
              <article key={idea.title} className={`${card} flex flex-col gap-2`}>
                <h3 className="font-semibold text-balance first-letter:uppercase">{idea.title}</h3>
                {!!idea.uses.length && <p className="text-sm text-dawn">{idea.uses.join(" · ")}</p>}
                <p>{idea.how}</p>
                <p className="text-sm text-muted">{idea.why}</p>
              </article>
            ))}
            {!!result.nutrients.length && (
              <div className={card}>
                <table className="w-full text-left text-sm tabular-nums">
                  <caption className="pb-2 text-left text-muted">Approximate, per 100 g, from USDA FoodData Central</caption>
                  <thead className="text-muted">
                    <tr>
                      <th className="py-1 font-medium">Food</th>
                      <th className="font-medium">kcal</th>
                      <th className="font-medium">Protein</th>
                      <th className="font-medium">Carbs</th>
                      <th className="font-medium">Fiber</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {result.nutrients.map((n) => (
                      <tr key={n.ingredient} title={n.food}>
                        <th scope="row" className="py-2 font-normal">
                          {n.ingredient}
                        </th>
                        <td>{n.kcal === undefined ? "–" : Math.round(n.kcal)}</td>
                        <td>{grams(n.protein)}</td>
                        <td>{grams(n.carbs)}</td>
                        <td>{grams(n.fiber)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
