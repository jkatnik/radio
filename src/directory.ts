import { isHttps, type Station } from "./stations";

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

export async function searchDirectory(query: string, signal: AbortSignal, canPlay: CanPlay): Promise<Station[]> {
  const params = new URLSearchParams({
    name: query,
    countrycode: "PL",
    is_https: "true",
    hidebroken: "true",
    order: "clickcount",
    reverse: "true",
    limit: "30",
  });
  const request = new AbortController();
  const abort = () => request.abort();
  signal.addEventListener("abort", abort);
  const timer = setTimeout(abort, TIMEOUT_MS);
  try {
    const response = await fetch(`${HOST}/json/stations/search?${params}`, { signal: request.signal });
    if (!response.ok) throw new Error(`Directory: HTTP ${response.status}`);
    return parseStations(await response.json(), canPlay);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", abort);
  }
}
