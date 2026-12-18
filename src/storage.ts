import { BUILTIN, isHttps, type Station } from "./stations";

export const VIEWS = ["sky", "light", "classic"] as const;
export type View = (typeof VIEWS)[number];
export type Saved = { favourites: Station[]; last: Station | null; volume: number; view: View };

const KEY = "radio";

function readStation(value: unknown): Station | null {
  if (typeof value !== "object" || value === null) return null;
  const { id, name, url, logo } = value as Record<string, unknown>;
  if (typeof id !== "string") return null;
  // A built-in station always takes its address from the code, so a corrected one reaches favourites too.
  const builtin = BUILTIN.find((station) => station.id === id);
  if (builtin) return builtin;
  if (typeof name !== "string" || !name || !isHttps(url)) return null;
  return { id, name, url, ...(isHttps(logo) && { logo }) };
}

export function load(): Saved {
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
  } catch {
    // damaged or blocked storage: defaults
  }
  const favourites = (Array.isArray(data.favourites) ? data.favourites : []).map(readStation).filter((station) => station !== null);
  const volume = typeof data.volume === "number" && data.volume >= 0 && data.volume <= 1 ? data.volume : 1;
  return {
    favourites: favourites.filter((station, i) => favourites.findIndex((other) => other.id === station.id) === i),
    last: readStation(data.last),
    volume,
    view: VIEWS.find((view) => view === data.view) ?? "sky",
  };
}

export function save(saved: Saved): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // storage unavailable: choices last until the page closes
  }
}
