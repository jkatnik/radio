import { type CSSProperties, type ReactNode, useEffect, useEffectEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { HEART } from "./heart";
import type { PlayerState } from "./player";
import { createSky, type Sky as Engine } from "./sky.js";
import "./sky.css";
import type { Station } from "./stations";

type Props = {
  state: PlayerState;
  statusText: string;
  /** Stations shown as clouds. */
  stations: Station[];
  favourites: Station[];
  volume: number;
  volumeWorks: boolean;
  onVolume: (volume: number) => void;
  onPlay: (station: Station) => void;
  onStop: () => void;
  onToggleFavourite: (station: Station) => void;
  onClassic: () => void;
  text: string;
  onText: (text: string) => void;
  sections: { title: string; stations: Station[] }[];
  notice: string | null;
  /** Shown under the list of stations. */
  children: ReactNode;
};

/** The animated view. The picture and the buttons on the clouds belong to sky.js, the search panel to React. */
export function Sky(props: Props) {
  const { state, stations, favourites, volume, volumeWorks, text, onText, sections, notice } = props;
  const root = useRef<HTMLElement>(null);
  const engine = useRef<Engine>(null);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [search, setSearch] = useState(false);
  const isOn = (station: Station) => state.station?.id === station.id && (state.status === "connecting" || state.status === "playing");
  const byId = (id: string) => [...stations, state.station].find((station) => station?.id === id);

  const onTap = useEffectEvent((id: string) => {
    const station = byId(id);
    if (station) isOn(station) ? props.onStop() : props.onPlay(station);
  });
  const onFavourite = useEffectEvent((id: string) => {
    const station = byId(id);
    if (station) props.onToggleFavourite(station);
  });
  const onVolume = useEffectEvent((value: number) => props.onVolume(value));
  const update = useEffectEvent(() => engine.current?.update({ stations, current: state.station, status: state.status, favourites, volume, search }));

  useEffect(() => {
    const sky = createSky(root.current!, {
      ios: !volumeWorks,
      onTap: (id) => onTap(id),
      onFavourite: (id) => onFavourite(id),
      onVolume: (value) => onVolume(value),
    });
    engine.current = sky;
    return () => {
      engine.current = null;
      sky.destroy();
    };
  }, [volumeWorks]);
  // Only what the picture shows; `stations` is a new array on every render, but follows from `favourites`.
  useEffect(() => update(), [volumeWorks, state, favourites, volume, search]);

  function open() {
    onText("");
    // Focus within the tap: otherwise the iPhone keeps its keyboard hidden.
    flushSync(() => setSearch(true));
    input.current?.focus({ preventScroll: true });
  }
  function close() {
    setSearch(false);
    onText("");
    opener.current?.focus({ preventScroll: true });
  }

  return (
    <main
      ref={root}
      className="sky"
      onKeyDown={(event) => {
        if (event.key === "Escape" && search) close();
      }}
    >
      <canvas data-part="field" aria-hidden="true" />
      <h1 className="sr-only">Radio</h1>
      <p role="status" className="sr-only">
        {state.station ? `${state.station.name}: ${props.statusText}` : "Wybierz stację"}
      </p>
      <header data-part="app">
        <button type="button" className="sky-icon" aria-label="Widok klasyczny" title="Widok klasyczny" onClick={props.onClassic}>
          <Glyph d="M6 4.5h12A2.5 2.5 0 0 1 20.5 7v10a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17V7A2.5 2.5 0 0 1 6 4.5zM3.5 9.5h17M3.5 14.5h17" />
        </button>
        <button ref={opener} type="button" className="sky-icon" aria-label="Szukaj stacji" title="Szukaj stacji" aria-expanded={search} aria-controls="sky-search" onClick={search ? close : open}>
          <Glyph d="M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0zM15.5 15.5l5 5" />
        </button>
      </header>
      {volumeWorks && (
        <input
          className="sky-volume sr-only"
          type="range"
          min="0"
          max="1"
          step="0.05"
          aria-label="Głośność"
          aria-valuetext={`${Math.round(volume * 100)}%`}
          value={volume}
          onChange={(event) => engine.current?.moveSun(event.target.valueAsNumber)}
        />
      )}
      <div data-part="clouds" role="group" aria-label="Stacje" />
      <div data-part="hearts" role="group" aria-label="Ulubione" />
      <div data-part="note" title={volumeWorks ? "Głośność" : undefined} />

      <dialog id="sky-search" open={search} aria-label="Lista stacji">
        <div className="sky-top">
          <input
            ref={input}
            type="search"
            autoComplete="off"
            maxLength={60}
            aria-label="Szukaj stacji"
            placeholder="Szukaj stacji"
            value={text}
            onChange={(event) => onText(event.target.value)}
          />
          <button type="button" className="sky-icon" aria-label="Zamknij" onClick={close}>
            <Glyph d="M6 6l12 12M18 6 6 18" />
          </button>
        </div>
        <div className="sky-list">
          <p role="status">{notice}</p>
          {sections.map(({ title, stations }) => (
            <section key={title}>
              <h2>{title}</h2>
              <ul role="list">
                {stations.map((station, i) => (
                  <li key={station.id} style={{ "--i": text ? -11 : i } as CSSProperties}>
                    <button
                      type="button"
                      className="sky-pick"
                      aria-current={state.station?.id === station.id || undefined}
                      onClick={() => {
                        if (!isOn(station)) props.onPlay(station);
                        close();
                      }}
                    >
                      {station.name}
                    </button>
                    <button
                      type="button"
                      id={`heart-${station.id}`}
                      className="sky-icon sky-favourite"
                      aria-pressed={favourites.some(({ id }) => id === station.id)}
                      aria-label={`Ulubiona: ${station.name}`}
                      onClick={() => props.onToggleFavourite(station)}
                    >
                      <Glyph d={HEART} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {props.children}
        </div>
      </dialog>
    </main>
  );
}

const Glyph = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);
