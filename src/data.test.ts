import { afterEach, expect, test, vi } from "vitest";
import { parseStations, queries, searchDirectory } from "./directory";
import { BUILTIN, initials, isHttps, matches } from "./stations";
import { caption } from "./sky.js";
import { load, save } from "./storage";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const stored = (value: string) => vi.stubGlobal("localStorage", { getItem: () => value });
const DEFAULTS = { favourites: [], last: null, volume: 1, view: "sky" as const };

test("built-in stations have unique ids and HTTPS addresses", () => {
  expect(new Set(BUILTIN.map(({ id }) => id)).size).toBe(13);
  expect(BUILTIN.every(({ url }) => isHttps(url))).toBe(true);
});

test("matching ignores case and Polish characters", () => {
  const station = BUILTIN.find(({ id }) => id === "nowy-swiat")!;
  for (const query of ["swiat", "ŚWIAT", " nowy ś", ""]) expect(matches(station, query)).toBe(true);
  expect(matches({ ...station, name: "Złote Przeboje" }, "zlote")).toBe(true);
  expect(matches(station, "zet")).toBe(false);
});

test("initials", () => {
  expect(["TOK FM", "Radio Nowy Świat", "Radio 357", "Radio", "***"].map(initials)).toEqual(["TOK", "NŚ", "357", "RAD", ""]);
});

test("cloud captions: without Radio, in two even lines when long", () => {
  expect(["Radio 357", "Radio Kiss Kiss Italia", "Radio", "Trójka"].map(caption)).toEqual([["357"], ["Kiss Kiss", "Italia"], ["Radio"], ["Trójka"]]);
  expect(caption("Bardzo długa nazwa stacji z katalogu").join(" ")).toHaveLength(26);
});

test("storage: damaged, foreign or blocked data gives defaults", () => {
  for (const value of ["{oops", "null", "[]", '{"favourites":{},"last":7,"volume":9}', '{"favourites":[null,{"id":"x","name":"X","url":"http://x.pl"}]}']) {
    stored(value);
    expect(load()).toEqual(DEFAULTS);
  }
  const blocked = () => {
    throw new Error("blocked");
  };
  vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });
  expect(load()).toEqual(DEFAULTS);
  expect(() => save(DEFAULTS)).not.toThrow();
});

test("storage: a built-in station takes its address from the code, others from storage", () => {
  const own = { id: "rb:1", name: "Moja", url: "https://moja.pl/live" };
  stored(JSON.stringify({ favourites: [{ id: "tok-fm", name: "TOK FM", url: "https://old.example/" }, own, own], last: own, volume: 0.4, view: "classic" }));
  expect(load()).toEqual({ favourites: [BUILTIN[0], own], last: own, volume: 0.4, view: "classic" });
});

const entry = { stationuuid: "1", name: " Trójka ", url_resolved: "https://t.pl/a", favicon: "http://t.pl/i.png", codec: "MP3", hls: 0 };

test("directory: keeps only well-formed, HTTPS, playable and unique entries", () => {
  const data = [
    entry,
    { ...entry, stationuuid: "2" },
    { ...entry, stationuuid: "3", url_resolved: "http://t.pl/b" },
    { ...entry, stationuuid: "4", url_resolved: "https://t.pl/hls", hls: 1 },
    { ...entry, stationuuid: "5", url_resolved: "https://t.pl/c", codec: "UNKNOWN" },
    { ...entry, stationuuid: "6", url_resolved: "javascript:alert(1)" },
    { ...entry, stationuuid: 7, url_resolved: "https://t.pl/d" },
    { ...entry, name: null, url_resolved: "https://t.pl/e" },
    null,
  ];
  const mp3Only = (mime: string) => mime === "audio/mpeg";
  expect(parseStations(data, mp3Only)).toEqual([{ id: "rb:1", name: "Trójka", url: "https://t.pl/a" }]);
  expect(parseStations(data, () => true).map(({ id }) => id)).toEqual(["rb:1", "rb:4"]);
  expect(() => parseStations({ error: true }, () => true)).toThrow();
});

test("directory: an HTTP error, a timeout and an abort reject", async () => {
  const { signal } = new AbortController();
  vi.stubGlobal("fetch", async () => new Response("", { status: 502 }));
  await expect(searchDirectory("x", signal, () => true)).rejects.toThrow("502");

  vi.useFakeTimers();
  const hang = (_: string, init: RequestInit) => new Promise((_, reject) => init.signal!.addEventListener("abort", () => reject(new Error("aborted"))));
  vi.stubGlobal("fetch", hang);
  const timedOut = expect(searchDirectory("x", signal, () => true)).rejects.toThrow("aborted");
  await vi.advanceTimersByTimeAsync(8_000);
  await timedOut;
  const controller = new AbortController();
  const aborted = expect(searchDirectory("x", controller.signal, () => true)).rejects.toThrow("aborted");
  controller.abort();
  await aborted;
});

test("remembers the light view; an unknown view means the animated one", () => {
  stored(JSON.stringify({ view: "light" }));
  expect(load().view).toBe("light");
  stored(JSON.stringify({ view: "other" }));
  expect(load().view).toBe("sky");
});

test("directory queries: a language asks everywhere, anything else by name and by tag in Poland", () => {
  for (const word of ["Włoski", "italian"]) expect(queries(word)).toEqual([{ language: "italian" }]);
  expect(queries("Jazz")).toEqual([{ name: "Jazz", countrycode: "PL" }, { tag: "jazz", countrycode: "PL" }]);
});

test("directory queries: a country, alone or with a genre", () => {
  for (const [word, countrycode] of [["USA", "US"], ["amerykańskie", "US"], ["brytyjskie", "GB"], ["Wielka Brytania", "GB"], ["hiszpańskie", "ES"]]) expect(queries(word!)).toEqual([{ countrycode }]);
  expect(queries("uk rock")).toEqual([{ name: "rock", countrycode: "GB" }, { tag: "rock", countrycode: "GB" }]);
  expect(queries("Ukraina")).toHaveLength(2);
});
