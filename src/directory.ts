import { isHttps, normalize, type Station } from "./stations";

// The only server the directory lists today (2026-12-18, /json/servers).
const HOST = "https://de1.api.radio-browser.info";
const TIMEOUT_MS = 8_000;

const MIME: Record<string, string> = {
  MP3: "audio/mpeg",
  AAC: "audio/aac",
  "AAC+": "audio/aac",
  OGG: "audio/ogg",
  OPUS: "audio/ogg; codecs=opus",
  FLAC: "audio/flac",
};
const HLS = "application/vnd.apple.mpegurl";

export type CanPlay = (mime: string) => boolean;

/** The directory is edited by anyone: take only well-formed HTTPS entries this browser can play. */
export function parseStations(data: unknown, canPlay: CanPlay): Station[] {
  if (!Array.isArray(data)) throw new Error("Unexpected directory response");
  const byUrl = new Map<string, Station>();
  for (const entry of data) {
    if (typeof entry !== "object" || entry === null) continue;
    const { stationuuid, name, url_resolved: url, favicon, codec, hls } = entry as Record<string, unknown>;
    if (typeof stationuuid !== "string" || typeof name !== "string" || !name.trim() || !isHttps(url)) continue;
    const mime = hls === 1 ? HLS : MIME[String(codec).toUpperCase()];
    if (!mime || !canPlay(mime) || byUrl.has(url)) continue;
    byUrl.set(url, { id: `rb:${stationuuid}`, name: name.trim().slice(0, 80), url, ...(isHttps(favicon) && { logo: favicon }) });
  }
  return [...byUrl.values()];
}

// Radio Browser knows languages by their English names; these are accepted in Polish too.
const LANGUAGES: Record<string, string> = {
  polski: "polish", wloski: "italian", angielski: "english", niemiecki: "german", francuski: "french",
  hiszpanski: "spanish", portugalski: "portuguese", czeski: "czech", ukrainski: "ukrainian",
};

// Words for a country, alone or followed by a genre or a name: "usa", "brytyjskie rock".
const COUNTRIES: Record<string, string[]> = {
  US: ["usa", "amerykanskie", "amerykanski", "american"],
  GB: ["uk", "brytyjskie", "brytyjski", "british", "wielka brytania"],
  ES: ["hiszpanskie", "hiszpania", "spain"],
  IT: ["wloskie", "wlochy", "italy"],
  PL: ["polskie", "polska"],
};

/** A country or a language asks beyond Poland; anything else is a name or a tag of a Polish station. */
export function queries(query: string): Record<string, string>[] {
  const word = normalize(query);
  for (const [countrycode, words] of Object.entries(COUNTRIES)) {
    const found = words.find((country) => word === country || word.startsWith(`${country} `));
    if (!found) continue;
    const rest = word.slice(found.length).trim();
    return rest ? [{ name: rest, countrycode }, { tag: rest, countrycode }] : [{ countrycode }];
  }
  const language = LANGUAGES[word] ?? Object.values(LANGUAGES).find((name) => name === word);
  return language ? [{ language }] : [{ name: query, countrycode: "PL" }, { tag: word, countrycode: "PL" }];
}

export async function searchDirectory(query: string, signal: AbortSignal, canPlay: CanPlay): Promise<Station[]> {
  const request = new AbortController();
  const abort = () => request.abort();
  signal.addEventListener("abort", abort);
  const timer = setTimeout(abort, TIMEOUT_MS);
  try {
    const found = await Promise.all(
      queries(query).map(async (by) => {
        const params = new URLSearchParams({ ...by, is_https: "true", hidebroken: "true", order: "clickcount", reverse: "true", limit: "30" });
        const response = await fetch(`${HOST}/json/stations/search?${params}`, { signal: request.signal });
        if (!response.ok) throw new Error(`Directory: HTTP ${response.status}`);
        const data: unknown = await response.json();
        if (!Array.isArray(data)) throw new Error("Unexpected directory response");
        return data;
      }),
    );
    return parseStations(found.flat(), canPlay);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", abort);
  }
}
