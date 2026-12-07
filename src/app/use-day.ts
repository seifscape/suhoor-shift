import { useEffect, useState } from "react";
import { getDay, type City, type Day } from "@/lib/prayer";

/** Prayer times for a city and date, with loading and retry. */
export function useDay(city: City | undefined, date: string | undefined) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; day?: Day }>();
  const key = city && date ? `${city.id}|${city.latitude}|${city.longitude}|${date}|${attempt}` : "";

  useEffect(() => {
    if (!city || !date) return;
    let stale = false;
    getDay(city, date).then(
      (day) => !stale && setResult({ key, day }),
      () => !stale && setResult({ key }),
    );
    return () => {
      stale = true;
    };
    // `key` covers city and date; their object identity may change on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const loading = result?.key !== key;
  return { day: loading ? undefined : result?.day, loading, retry: () => setAttempt((n) => n + 1) };
}
