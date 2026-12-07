import usda from "./usda.json" with { type: "json" };

export type Meal = "suhoor" | "iftar" | "meal";
export type Idea = { title: string; uses: string[]; how: string; why: string };
export type Nutrients = { ingredient: string; food: string; kcal?: number; protein?: number; carbs?: number; fiber?: number };

type Role = "protein" | "carb" | "fiber" | "fluid";
const ROLE_LABEL: Record<Role, string> = { protein: "protein", carb: "slow-release carbs", fiber: "fiber", fluid: "water-rich food" };

// [table name, spellings, what it brings]
const FOODS: [string, string[], Role[]][] = [
  ["peanut butter", ["peanut butter"], ["protein"]],
  ["sweet potato", ["sweet potato", "sweet potatoes"], ["carb", "fiber"]],
  ["greek yogurt", ["greek yogurt", "yogurt", "yoghurt"], ["protein", "fluid"]],
  ["eggs", ["egg", "eggs"], ["protein"]],
  ["milk", ["milk"], ["protein", "fluid"]],
  ["cheese", ["cheese", "cheddar"], ["protein"]],
  ["chicken", ["chicken"], ["protein"]],
  ["tuna", ["tuna"], ["protein"]],
  ["tofu", ["tofu"], ["protein"]],
  ["lentils", ["lentil", "lentils"], ["protein", "fiber"]],
  ["chickpeas", ["chickpea", "chickpeas", "garbanzo"], ["protein", "fiber"]],
  ["beans", ["bean", "beans", "foul", "ful"], ["protein", "fiber"]],
  ["hummus", ["hummus"], ["fiber"]],
  ["almonds", ["almond", "almonds"], ["protein", "fiber"]],
  ["oats", ["oat", "oats", "oatmeal"], ["carb", "fiber"]],
  ["rice", ["rice"], ["carb"]],
  ["bread", ["bread", "toast", "pita", "wrap", "tortilla"], ["carb"]],
  ["quinoa", ["quinoa"], ["carb", "protein"]],
  ["potato", ["potato", "potatoes"], ["carb"]],
  ["banana", ["banana", "bananas"], ["carb", "fiber"]],
  ["dates", ["date", "dates"], ["carb", "fiber"]],
  ["apple", ["apple", "apples"], ["fiber", "fluid"]],
  ["orange", ["orange", "oranges"], ["fluid", "fiber"]],
  ["cucumber", ["cucumber", "cucumbers"], ["fluid"]],
  ["tomato", ["tomato", "tomatoes"], ["fluid"]],
  ["spinach", ["spinach"], ["fiber"]],
  ["carrot", ["carrot", "carrots"], ["fiber"]],
  ["watermelon", ["watermelon"], ["fluid"]],
];

// shortcut: whole-word match only, so "coconut milk" counts as milk; use a real food matcher if that misleads people.
function match(ingredient: string) {
  return FOODS.find(([, spellings]) => spellings.some((s) => new RegExp(`\\b${s}\\b`, "i").test(ingredient)));
}

export function parseIngredients(text: string): string[] {
  const items = text
    .split(/[,\n;]+/)
    .map((x) => x.replace(/[^\p{L}\p{N} '()%-]/gu, "").trim().toLowerCase().slice(0, 40))
    .filter(Boolean);
  return [...new Set(items)].slice(0, 12);
}

type Row = { description: string; kcal?: number; protein?: number; carbs?: number; fiber?: number };

/** Typical values from the saved USDA table. */
export function tableNutrients(ingredient: string): Nutrients | undefined {
  const name = match(ingredient)?.[0];
  const row = name ? (usda as Record<string, Row>)[name] : undefined;
  if (!row) return;
  const { description, kcal, protein, carbs, fiber } = row;
  return { ingredient, food: description, kcal, protein, carbs, fiber };
}

const FORMATS: Record<Meal, [string, string][]> = {
  suhoor: [
    ["Suhoor bowl", "Put everything in one bowl, warm what needs warming, and eat slowly with a large glass of water."],
    ["Quick suhoor plate", "Cook or heat the main item, put the rest alongside, and drink water between bites."],
    ["Pack-for-shift box", "Prepare it before work in a lidded box, so suhoor is ready even if your break is short."],
  ],
  iftar: [
    ["Gentle iftar plate", "Start with water and something small, pray if you like, then eat the plate."],
    ["One-pan iftar", "Cook the items together in one pan with your usual spices, and serve with water."],
    ["Iftar on shift box", "Pack it cold or reheatable, with water and a bite you can eat the moment the fast ends."],
  ],
  meal: [
    ["Simple bowl", "Put everything in one bowl, warm what needs warming, and have water with it."],
    ["One-pan meal", "Cook the items together in one pan with your usual spices."],
    ["Pack-for-shift box", "Prepare it before work in a lidded box so it is ready on your break."],
  ],
};

/** No network, same input gives the same ideas. */
export function fallbackIdeas(ingredients: string[], meal: Meal): Idea[] {
  const known = ingredients.map((name) => ({ name, roles: match(name)?.[2] ?? [] }));
  const others = known.filter((x) => !x.roles.length).map((x) => x.name);

  return FORMATS[meal].map(([format, how], i) => {
    const uses: string[] = [];
    const has: string[] = [];
    const missing: string[] = [];
    for (const role of ["protein", "carb", "fiber", "fluid"] as const) {
      const options = known.filter((x) => x.roles.includes(role));
      if (!options.length) {
        missing.push(ROLE_LABEL[role]);
        continue;
      }
      const pick = options[i % options.length].name;
      if (!uses.includes(pick)) uses.push(pick);
      has.push(`${ROLE_LABEL[role]} (${pick})`);
    }
    if (others.length) uses.push(others[i % others.length]);
    const why = [
      has.length ? `Brings ${has.join(", ")}.` : "We don't know these ingredients, so we can't say what they bring.",
      has.length && missing.length ? `Also good if you have it: ${missing.join(", ")}.` : "",
    ];
    return { title: `${format} with ${uses.slice(0, 2).join(" and ")}`, uses, how, why: why.filter(Boolean).join(" ") };
  });
}

/** Model output is untrusted: accept only the expected shape, with bounded lengths. */
export function parseIdeas(reply: string): Idea[] | null {
  try {
    const { ideas } = JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1));
    const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
    const clean: Idea[] = ideas.slice(0, 3).map((x: Record<string, unknown>) => ({
      title: text(x.title, 80),
      uses: Array.isArray(x.uses) ? x.uses.slice(0, 12).map((u) => text(u, 40)).filter(Boolean) : [],
      how: text(x.how, 300),
      why: text(x.why, 200),
    }));
    return clean.length >= 2 && clean.every((x) => x.title && x.how) ? clean : null;
  } catch {
    return null;
  }
}
