"use client";

import { useEffect, useState, type FormEvent } from "react";
import { City, Day, DEFAULT_DATE, fastingMinutes, getDay, searchCities, toMinutes } from "@/lib/prayer";

const ROWS = [
  ["Fajr", "الفجر"],
  ["Sunrise", "الشروق"],
  ["Dhuhr", "الظهر"],
  ["Asr", "العصر"],
  ["Maghrib", "المغرب"],
  ["Isha", "العشاء"],
] as const;

// Times are already city-local, so format them in UTC to avoid shifting them.
const clock = (hhmm: string) =>
  new Date(toMinutes(hhmm) * 60_000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", timeZone: "UTC" });

const place = (c: City) => [c.admin1, c.country].filter(Boolean).join(", ");

const field = "h-12 w-full rounded-xl border border-line bg-raised px-4 text-base placeholder:text-muted";
const button = "h-12 shrink-0 rounded-xl bg-dawn px-5 font-semibold text-night hover:brightness-110 disabled:opacity-60";

export function FastingDay() {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<{ busy?: boolean; cities?: City[]; failed?: boolean }>({});
  const [city, setCity] = useState<City>();
  const [date, setDate] = useState(DEFAULT_DATE);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; day?: Day }>();

  const key = city && `${city.id}|${date}|${attempt}`;

  useEffect(() => {
    if (!city || !key) return;
    let stale = false;
    getDay(city, date).then(
      (day) => !stale && setResult({ key, day }),
      () => !stale && setResult({ key }),
    );
    return () => {
      stale = true;
    };
  }, [city, date, key]);

  async function onSearch(event: FormEvent) {
    event.preventDefault();
    if (query.trim().length < 2) return;
    setSearch({ busy: true });
    try {
      setSearch({ cities: await searchCities(query) });
    } catch {
      setSearch({ failed: true });
    }
  }

  const loading = key !== undefined && result?.key !== key;
  const day = !loading ? result?.day : undefined;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <form onSubmit={onSearch} className="flex gap-2">
          <label htmlFor="city" className="sr-only">
            City
          </label>
          <input
            id="city"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Your city, e.g. Dearborn"
            autoComplete="off"
            required
            minLength={2}
            className={field}
          />
          <button type="submit" disabled={search.busy} className={button}>
            {search.busy ? "Searching…" : "Search"}
          </button>
        </form>

        <div aria-live="polite">
          {search.failed && <p className="text-warn">City search didn’t respond. Check your connection and search again.</p>}
          {search.cities?.length === 0 && <p className="text-muted">No city found. Try the spelling without the region.</p>}
          {!!search.cities?.length && (
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
              {search.cities.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setCity(c);
                      setSearch({});
                      setQuery(c.name);
                    }}
                    className="flex min-h-12 w-full flex-col items-start px-4 py-2 text-left hover:bg-raised"
                  >
                    <span className="font-medium">{c.name}</span>
                    <span className="text-sm text-muted">{place(c)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <label className="flex items-center gap-3 text-muted">
          Date
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className={`${field} text-ink`} />
        </label>
      </div>

      <section aria-live="polite" aria-busy={loading} className="flex flex-col gap-5">
        {!city && <p className="text-muted">Search for your city to see when the fast starts and ends.</p>}
        {loading && <p className="text-muted">Getting times for {city?.name}…</p>}
        {city && !loading && !day && (
          <div className="flex flex-col items-start gap-3">
            <p className="text-warn">Couldn’t get prayer times for {city.name} on this date.</p>
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className={button}>
              Try again
            </button>
          </div>
        )}
        {city && day && (
          <>
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold text-balance">
                {city.name}
                {day.hijri && <span className="font-normal text-muted"> · {day.hijri}</span>}
              </h2>
              <p className="text-4xl font-semibold tracking-tight text-dawn tabular-nums">
                {clock(day.times.Fajr)} – {clock(day.times.Maghrib)}
              </p>
              <p className="text-muted">
                Fasting window: {Math.floor(fastingMinutes(day) / 60)} h {fastingMinutes(day) % 60} min, Fajr to Maghrib
              </p>
            </div>

            <ul className="divide-y divide-line border-y border-line">
              {ROWS.map(([name, arabic]) => {
                const edge = name === "Fajr" || name === "Maghrib";
                return (
                  <li key={name} className={`flex items-baseline gap-3 py-3 ${edge ? "text-dawn" : ""}`}>
                    <span className="font-medium">{name}</span>
                    <span lang="ar" dir="rtl" className="text-muted">
                      {arabic}
                    </span>
                    <span className="ml-auto text-lg tabular-nums">{clock(day.times[name])}</span>
                  </li>
                );
              })}
            </ul>
            <p className="text-sm text-muted">
              Calculation: {day.method}. Times can differ slightly from your local mosque; follow the one you trust.
            </p>
          </>
        )}
      </section>
    </div>
  );
}
