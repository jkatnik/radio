export type Station = { id: string; name: string; url: string; logo?: string };

// Addresses verified by `npm run check:streams`. HTTPS only: the page cannot play http:// streams.
export const BUILTIN: readonly Station[] = [
  { id: "tok-fm", name: "TOK FM", url: "https://radiostream.pl/tuba10-1.mp3" },
  { id: "radio-357", name: "Radio 357", url: "https://stream.radio357.pl/" },
  { id: "nowy-swiat", name: "Radio Nowy Świat", url: "https://stream.nowyswiat.online/mp3" },
  { id: "rmf-fm", name: "RMF FM", url: "https://rs6-krk2.rmfstream.pl/rmf_fm" },
  { id: "radio-zet", name: "Radio ZET", url: "https://zt.cdn.eurozet.pl/zet-old.mp3" },
  { id: "eska", name: "Radio Eska", url: "https://waw.ic.smcdn.pl/2380-1.mp3" },
  { id: "antyradio", name: "Antyradio", url: "https://an.cdn.eurozet.pl/ant-web.mp3" },
  { id: "kiss-kiss-italia", name: "Radio Kiss Kiss Italia", url: "https://kisskiss.fluidstream.eu/KKItalia.mp3" },
  { id: "kiss-kiss-napoli", name: "Radio Kiss Kiss Napoli", url: "https://kisskiss.fluidstream.eu/KKNapoli.mp3" },
  { id: "rai-1", name: "Rai Radio 1", url: "https://icestreaming.rai.it/1.mp3" },
  { id: "rai-2", name: "Rai Radio 2", url: "https://icestreaming.rai.it/2.mp3" },
  { id: "rai-3", name: "Rai Radio 3", url: "https://icestreaming.rai.it/3.mp3" },
  { id: "rai-4", name: "Rai Radio 4", url: "https://icestreaming.rai.it/4.mp3" },
];

export const isHttps = (value: unknown): value is string => typeof value === "string" && URL.canParse(value) && new URL(value).protocol === "https:";

/** Lower case without Polish diacritics ("ł" has no Unicode decomposition). */
export const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("ł", "l")
    .trim();

export const matches = (station: Station, query: string) => normalize(station.name).includes(normalize(query));

/** Text for the tile of a station without a logo: "TOK FM" → "TOK", "Radio Nowy Świat" → "NŚ". */
export function initials(name: string): string {
  const all = name.match(/[\p{L}\p{N}]+/gu) ?? [];
  const words = all.filter((word) => !/^(radio|fm)$/i.test(word));
  const used = words.length ? words : all;
  const text = used.length === 1 ? used[0]!.slice(0, 3) : used.slice(0, 3).map((word) => word[0]).join("");
  return text.toUpperCase();
}
