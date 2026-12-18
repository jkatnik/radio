import { type CSSProperties, type ReactNode, useEffect, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { Bike, useForecast } from "./Bike";
import { searchDirectory } from "./directory";
import { canPrompt, dismiss, dismissedRecently, isInstalled, isIos, onInstallChange, prompt } from "./install";
import { HEART } from "./heart";
import { canSetVolume, connectMediaSession, createPlayer, type PlayerState } from "./player";
import { Sky } from "./Sky";
import { BUILTIN, initials, matches, type Station } from "./stations";
import { load, save, type View, VIEWS } from "./storage";
import "./light.css";

const saved = load();
/** ?skin=clouds, ?skin=light or ?skin=classic forces a view without changing the remembered one. */
const SKINS = new Map<string | null, View>([["clouds", "sky"], ["light", "light"], ["classic", "classic"]]);
const forced = SKINS.get(new URLSearchParams(location.search).get("skin"));
const audio = new Audio();
const volumeWorks = canSetVolume(audio, isIos());
if (volumeWorks) audio.volume = saved.volume;
const player = createPlayer(audio, saved.last);
connectMediaSession(player);
const canPlay = (mime: string) => audio.canPlayType(mime) !== "";

const STATUS_TEXT = { stopped: "Zatrzymane", connecting: "Łączenie…", playing: "Na żywo", error: "Stacja nie odpowiada" };
const STATUS_STYLE = {
  stopped: "bg-neutral-soft text-ink-muted",
  connecting: "bg-neutral-soft text-ink-muted",
  playing: "bg-ok-soft text-ok",
  error: "bg-danger-soft text-danger",
};

const VIEW = {
  sky: { label: "Widok animowany", icon: "M7 18.5h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 9.6 4.5 4.5 0 0 0 7 18.5z" },
  light: { label: "Widok lekki", icon: "M3 19q4.5-7 9-3t9-4v7zM9.5 6.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" },
  classic: { label: "Widok klasyczny", icon: "M6 4.5h12A2.5 2.5 0 0 1 20.5 7v10a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17V7A2.5 2.5 0 0 1 6 4.5zM3.5 9.5h17M3.5 14.5h17" },
};

type Directory = { query: string; stations: Station[]; failed: boolean };

/** Results carry their query, so a late answer to an earlier one is never shown. */
function useDirectory(query: string): Directory | null {
  const [result, setResult] = useState<Directory | null>(null);
  useEffect(() => {
    if (query.length < 2) return;
    const controller = new AbortController();
    const finish = (stations: Station[], failed: boolean) => {
      if (!controller.signal.aborted) setResult({ query, stations, failed });
    };
    const timer = setTimeout(() => {
      searchDirectory(query, controller.signal, canPlay).then(
        (stations) => finish(stations, false),
        () => finish([], true),
      );
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);
  return result?.query === query ? result : null;
}

export function App() {
  const state = useSyncExternalStore(player.subscribe, player.getState);
  const [favourites, setFavourites] = useState(saved.favourites);
  const [volume, setVolume] = useState(saved.volume);
  const [chosen, setChosen] = useState(saved.view);
  const [view, setView] = useState(forced ?? saved.view);
  const [text, setText] = useState("");
  const query = text.trim();
  const directory = useDirectory(query);
  const forecast = useForecast(view !== "classic");
  const [forecastOpen, setForecastOpen] = useState(false);

  useEffect(() => save({ favourites, last: state.station, volume, view: chosen }), [favourites, state.station, volume, chosen]);

  // The animated view colours the system bar itself, by day and by night.
  useEffect(() => {
    if (view !== "sky") document.querySelector('meta[name="theme-color"]')?.setAttribute("content", view === "light" ? "#5fb2f7" : "#ffffff");
  }, [view]);

  const isFavourite = (station: Station) => favourites.some(({ id }) => id === station.id);
  const known = [...favourites, ...BUILTIN.filter((station) => !isFavourite(station))];
  const fromDirectory = (directory?.stations ?? []).filter((station) => !known.some(({ id, url }) => id === station.id || url === station.url));
  const sections = [
    { title: "Ulubione", stations: favourites.filter((station) => matches(station, query)) },
    { title: "Stacje", stations: BUILTIN.filter((station) => !isFavourite(station) && matches(station, query)) },
    { title: "Z katalogu", stations: fromDirectory },
  ].filter(({ stations }) => stations.length > 0);
  const searching = query.length >= 2 && !directory;

  function toggleFavourite(station: Station) {
    // The row moves to another section: keep the keyboard focus on its heart.
    flushSync(() => setFavourites(isFavourite(station) ? favourites.filter(({ id }) => id !== station.id) : [...favourites, station]));
    document.getElementById(`heart-${station.id}`)?.focus({ preventScroll: true });
  }

  function changeVolume(value: number) {
    audio.volume = value;
    setVolume(value);
  }

  function show(next: View) {
    setText("");
    setForecastOpen(false);
    setView(next);
    setChosen(next);
  }

  const notice = directory?.failed
    ? "Katalog stacji jest chwilowo niedostępny"
    : searching
      ? "Szukam w katalogu…"
      : query && sections.length === 0
        ? "Nie znaleziono stacji"
        : null;

  // One button for all the views: it keeps its place and the focus while they change under it.
  const next = VIEWS[(VIEWS.indexOf(view) + 1) % VIEWS.length]!;
  const viewSwitch = (
    <button type="button" className="view-switch" aria-label={VIEW[next].label} title={VIEW[next].label} onClick={() => show(next)}>
      <Icon className="size-6">
        <path d={VIEW[next].icon} />
      </Icon>
    </button>
  );

  if (view === "sky") {
    return (
      <>
        {viewSwitch}
        <div className="bike-corner driving">
          <Bike forecast={forecast} onOpen={setForecastOpen} />
        </div>
        <Sky
          state={state}
          statusText={STATUS_TEXT[state.status]}
          stations={known}
          favourites={favourites}
          volume={volume}
          volumeWorks={volumeWorks}
          onVolume={changeVolume}
          onPlay={player.play}
          onStop={player.stop}
          onToggleFavourite={toggleFavourite}
          clear={forecastOpen}
          text={text}
          onText={setText}
          sections={sections}
          notice={notice}
        >
          <InstallOffer />
        </Sky>
      </>
    );
  }

  return (
    <>
      {viewSwitch}
      <div className={view}>
        <header className="border-b border-line bg-surface-raised px-4 pt-[env(safe-area-inset-top)] sm:px-8">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3.5 sm:pr-14">
            <h1 className="flex min-h-11 items-center gap-2.5 text-lg font-semibold tracking-tight">
              <img src="/icon.svg" alt="" width="28" height="28" />
              Radio
            </h1>
            <label htmlFor="search" className="sr-only">
              Szukaj stacji
            </label>
            <input
              id="search"
              type="search"
              autoComplete="off"
              maxLength={60}
              placeholder="Nazwa, gatunek, język"
              value={text}
              onChange={(event) => setText(event.target.value)}
              className="min-h-11 w-full rounded-lg border border-line bg-surface-raised px-3 text-base placeholder:text-ink-muted sm:ml-auto sm:w-72 sm:text-sm"
            />
          </div>
        </header>

        <main className="mx-auto flex max-w-[68rem] flex-col gap-4 px-4 pt-5 pb-44 sm:px-8 sm:pt-7">
          <p role="status" className="text-ink-muted empty:hidden">
            {notice}
          </p>

          <div className={`grid items-start gap-4 sm:gap-6 ${sections.length > 1 ? "lg:grid-cols-2" : ""}`}>
            {sections.map(({ title, stations }) => (
              <section key={title} className="overflow-clip rounded-xl border border-line bg-surface-raised shadow-card">
                <h2 className="border-b border-line px-5 py-3.5 text-[0.9375rem] font-semibold tracking-tight">{title}</h2>
                <ul role="list" className="divide-y divide-line">
                  {stations.map((station) => (
                    <Row key={station.id} station={station} state={state} favourite={isFavourite(station)} onToggle={() => toggleFavourite(station)} />
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <InstallOffer />
        </main>

        <PlayerBar state={state} volume={volume} onVolume={changeVolume}>
          {view === "light" && (
            <div className="bike-corner">
              <Bike forecast={forecast} />
            </div>
          )}
        </PlayerBar>
      </div>
    </>
  );
}

function Row({ station, state, favourite, onToggle }: { station: Station; state: PlayerState; favourite: boolean; onToggle: () => void }) {
  const active = state.station?.id === station.id && state.status !== "stopped";
  return (
    <li data-favourite={favourite || undefined} className={`flex items-center pr-2 ${active ? "bg-accent-soft" : "hover:bg-surface-hover"}`}>
      <button
        type="button"
        aria-current={active || undefined}
        onClick={() => {
          if (!active || state.status === "error") player.play(station);
        }}
        className="flex min-h-15 min-w-0 flex-1 items-center gap-3 py-2 pr-3 pl-5 text-left -outline-offset-2"
      >
        <Tile station={station} />
        <span className={`min-w-0 flex-1 font-medium ${active ? "text-accent" : ""}`}>{station.name}</span>
        {active && state.status === "playing" && (
          <span className="bars flex h-4 gap-0.5 text-accent" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        )}
      </button>
      <button
        type="button"
        id={`heart-${station.id}`}
        aria-pressed={favourite}
        aria-label={`Ulubiona: ${station.name}`}
        onClick={onToggle}
        className={`grid size-11 shrink-0 place-items-center rounded-lg -outline-offset-2 hover:bg-accent-soft hover:text-accent ${favourite ? "text-accent" : "text-ink-muted"}`}
      >
        <Icon className="size-5" fill={favourite ? "currentColor" : "none"}>
          <path d={HEART} />
        </Icon>
      </button>
    </li>
  );
}

function Tile({ station }: { station: Station }) {
  const [broken, setBroken] = useState<string>();
  return (
    <span className="tile grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-neutral-soft text-xs font-semibold text-ink-muted" aria-hidden="true">
      {station.logo && broken !== station.logo ? (
        <img src={station.logo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(station.logo)} className="size-full object-contain" />
      ) : (
        initials(station.name)
      )}
    </span>
  );
}

function PlayerBar({ state: { station, status }, volume, onVolume, children }: { state: PlayerState; volume: number; onVolume: (value: number) => void; children: ReactNode }) {
  const on = status !== "stopped";
  return (
    <footer className="player fixed inset-x-0 bottom-0 border-t border-line bg-surface-raised">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-3.5 gap-y-1">
        {station && <Tile station={station} />}
        <div role="status" className="min-w-0 flex-1">
          <p className="line-clamp-2 font-medium">{station?.name ?? "Wybierz stację"}</p>
          {station && <p className={`mt-0.5 w-fit rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[status]}`}>{STATUS_TEXT[status]}</p>}
        </div>
        {status === "error" && (
          <button type="button" onClick={() => player.play()} className="min-h-11 rounded-lg border border-line px-4 font-medium shadow-card hover:bg-surface-hover">
            Spróbuj ponownie
          </button>
        )}
        {station && (
          <button
            type="button"
            aria-label={on ? "Zatrzymaj" : "Włącz"}
            onClick={() => (on ? player.stop() : player.play())}
            className="grid size-12 shrink-0 place-items-center rounded-full shadow-card bg-accent text-on-accent hover:bg-accent-hover"
          >
            <Icon className="size-6" fill="currentColor">
              {on ? <rect x="6" y="6" width="12" height="12" rx="1.5" /> : <path d="M8 5.5v13l10.5-6.5z" />}
            </Icon>
          </button>
        )}
        {volumeWorks && (
          <label className="flex w-full items-center gap-3 text-ink-muted sm:w-36">
            <Icon className="size-5">
              <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />
            </Icon>
            <span className="sr-only">Głośność</span>
            <input type="range" min="0" max="1" step="0.05" value={volume} style={{ "--level": volume } as CSSProperties} onChange={(event) => onVolume(event.target.valueAsNumber)} className="h-11 min-w-0 flex-1" />
          </label>
        )}
      </div>
      {children}
    </footer>
  );
}

function InstallOffer() {
  const [, rerender] = useState(0);
  const [hidden, setHidden] = useState(() => dismissedRecently() || isInstalled());
  useEffect(() => onInstallChange(() => rerender((n) => n + 1)), []);
  const ios = isIos();
  if (hidden || isInstalled() || (!ios && !canPrompt())) return null;
  return (
    <aside aria-labelledby="install-title" className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface-raised px-5 py-4 shadow-card">
      <div className="min-w-48 flex-1">
        <h2 id="install-title" className="font-medium">
          Radio na ekranie głównym
        </h2>
        <p className="text-ink-muted">{ios ? "Wybierz Udostępnij → Do ekranu początkowego." : "Uruchamiaj je jak zwykłą aplikację."}</p>
      </div>
      {!ios && (
        <button type="button" onClick={() => void prompt()} className="min-h-11 rounded-lg bg-accent px-4 font-medium text-on-accent hover:bg-accent-hover">
          Zainstaluj
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          dismiss();
          setHidden(true);
        }}
        className="min-h-11 rounded-lg px-3 font-medium text-ink-muted hover:text-ink"
      >
        Nie teraz
      </button>
    </aside>
  );
}

function Icon({ children, className, fill = "none" }: { children: ReactNode; className: string; fill?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill={fill} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}
