"use client";

import { useEffect, useState, type FormEvent } from "react";
import { City, DEFAULT_DATE, fastingMinutes, searchCities, toMinutes } from "@/lib/prayer";
import { clock, duration } from "@/lib/schedule";
import { ScheduleForm } from "./schedule-form";
import { button, field } from "./ui";
import { useDay } from "./use-day";

const ROWS = [
  ["Fajr", "الفجر"],
  ["Sunrise", "الشروق"],
  ["Dhuhr", "الظهر"],
  ["Asr", "العصر"],
  ["Maghrib", "المغرب"],
  ["Isha", "العشاء"],
] as const;

const place = (c: City) => [c.admin1, c.country].filter(Boolean).join(", ");

// Preloaded so a first visit needs no typing.
const EXAMPLE: City = { id: 4990510, name: "Dearborn", admin1: "Michigan", country: "United States", latitude: 42.32226, longitude: -83.17631, timezone: "America/Detroit" };

// Survives moving to the plan page and back.
let chosen: { city: City; date: string } | undefined;

export function FastingDay() {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<{ busy?: boolean; cities?: City[]; failed?: boolean }>({});
  const [city, setCity] = useState<City>(chosen?.city ?? EXAMPLE);
  const [date, setDate] = useState(chosen?.date ?? DEFAULT_DATE);
  const { day, loading, retry } = useDay(city, date);

  useEffect(() => {
    chosen = { city, date };
  }, [city, date]);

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

  return (
    <div className="flex flex-col gap-6">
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

        {city.id === EXAMPLE.id && <p className="text-sm text-muted">Showing Dearborn, Michigan as an example. Search to use your city.</p>}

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
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className={field} />
        </label>
      </div>

      <section aria-live="polite" aria-busy={loading} className="flex flex-col gap-5">
        {loading && <p className="text-muted">Getting times for {city.name}…</p>}
        {!loading && !day && (
          <div className="flex flex-col items-start gap-3">
            <p className="text-warn">Couldn’t get prayer times for {city.name} on this date.</p>
            <button type="button" onClick={retry} className={button}>
              Try again
            </button>
          </div>
        )}
        {day && (
          <>
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold text-balance">
                {city.name}
                {day.hijri && <span className="font-normal text-muted"> · {day.hijri}</span>}
              </h2>
              <p className="text-4xl font-semibold tracking-tight text-dawn tabular-nums">
                {clock(toMinutes(day.times.Fajr))} – {clock(toMinutes(day.times.Maghrib))}
              </p>
              <p className="text-muted">
                Fasting window: {duration(fastingMinutes(day))}, Fajr to Maghrib
              </p>
            </div>

            <details>
              <summary className="min-h-11 cursor-pointer py-2 underline underline-offset-4">All prayer times</summary>
              <ul className="divide-y divide-line border-y border-line">
              {ROWS.map(([name, arabic]) => {
                const edge = name === "Fajr" || name === "Maghrib";
                return (
                  <li key={name} className={`flex items-baseline gap-3 py-3 ${edge ? "text-dawn" : ""}`}>
                    <span className="font-medium">{name}</span>
                    <span lang="ar" dir="rtl" className="text-muted">
                      {arabic}
                    </span>
                    <span className="ml-auto text-lg tabular-nums">{clock(toMinutes(day.times[name]))}</span>
                  </li>
                );
              })}
            </ul>
            <p className="pt-2 text-sm text-muted">
              Calculation: {day.method}. Times can differ slightly from your local mosque; follow the one you trust.
            </p>
            </details>
          </>
        )}
      </section>

      <ScheduleForm city={city} date={date} day={day} loading={loading} />
    </div>
  );
}
