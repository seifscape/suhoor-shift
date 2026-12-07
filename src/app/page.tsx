import { FastingDay } from "./fasting-day";

const link = "underline underline-offset-4 hover:text-ink";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 py-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Suhoor Shift</h1>
        <p className="text-muted">Plans your Ramadan day (suhoor, prayers, sleep and iftar) around night shifts, long drives and baby wake-ups.</p>
      </header>

      <FastingDay />

      <footer className="mt-auto flex flex-col gap-2 text-sm text-muted">
        <p>A planning aid, not medical advice or a religious ruling.</p>
        <p>
          Prayer times by{" "}
          <a className={link} href="https://aladhan.com">
            AlAdhan
          </a>
          . Location data by{" "}
          <a className={link} href="https://open-meteo.com">
            Open-Meteo.com
          </a>{" "}
          (
          <a className={link} href="https://creativecommons.org/licenses/by/4.0/">
            CC BY 4.0
          </a>
          ), based on{" "}
          <a className={link} href="https://www.geonames.org">
            GeoNames
          </a>
          .
        </p>
      </footer>
    </main>
  );
}
