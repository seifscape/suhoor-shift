// Called from the browser, so each visitor gets their own rate limit and no proxy route is needed.

export const DEFAULT_DATE = "2027-02-08"; // 1 Ramadan 1448

export type City = {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
  timezone: string;
};

const PRAYERS = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

export type Day = {
  times: Record<(typeof PRAYERS)[number], string>; // "HH:MM", city local time
  method: string;
  hijri?: string;
};

type Hijri = { day: string; month: { en: string }; year: string };

async function getJson(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}

export async function searchCities(query: string): Promise<City[]> {
  const params = new URLSearchParams({ name: query.trim(), count: "6", language: "en" });
  const body = await getJson(`https://geocoding-api.open-meteo.com/v1/search?${params}`);
  return body.results ?? [];
}

export function parseDay(body: unknown): Day {
  const data = (body as { data?: { timings?: Record<string, string>; meta?: { method?: { name?: string } }; date?: { hijri?: Hijri } } })?.data;
  const times = {} as Day["times"];
  for (const name of PRAYERS) {
    const value = data?.timings?.[name]?.slice(0, 5);
    if (!value || !/^\d\d:\d\d$/.test(value)) throw new Error(`No ${name} time for this place and date`);
    times[name] = value;
  }
  const h = data?.date?.hijri;
  return {
    times,
    method: data?.meta?.method?.name ?? "default method",
    hijri: h && `${Number(h.day)} ${h.month.en} ${h.year}`,
  };
}

export async function getDay(city: City, date: string): Promise<Day> {
  const [y, m, d] = date.split("-");
  const params = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    timezonestring: city.timezone,
  });
  return parseDay(await getJson(`https://api.aladhan.com/v1/timings/${d}-${m}-${y}?${params}`));
}

export const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Fajr to Maghrib, in minutes. */
export const fastingMinutes = (day: Day) => toMinutes(day.times.Maghrib) - toMinutes(day.times.Fajr);
