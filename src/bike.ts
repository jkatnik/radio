// "Can I ride to work today?" — openspec/specs/bike-weather. Thresholds are meant to be tuned here.
const FIRST = 4;
const LAST = 18;
/** Hours of the two rides: 8–9 and 16–17. */
export const RIDES = [8, 16];
const FROST = -1; // °C, this cold or colder is too cold
const MAX_CHANCE = 15; // %, this much is already too much
const DRY_HOURS = 4;
const WET_MM = 1;

const URL =
  "https://api.open-meteo.com/v1/forecast?latitude=51.11&longitude=17.04&timezone=Europe%2FWarsaw&forecast_days=2" +
  "&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,is_day";

/** `temp`, `code` and `day` are at `hour`; `chance` and `mm` cover the hour that starts then. */
export type Hour = { hour: number; temp: number; chance: number; mm: number; code: number; day: boolean };

/** Monday to Friday, 5:00–9:00 device time. */
export const inWindow = (now: Date) => now.getDay() % 6 !== 0 && now.getHours() >= 5 && now.getHours() < 9;

const two = (n: number) => String(n).padStart(2, "0");

export type Forecast = { today: Hour[]; tomorrow: Hour[] | null };

/** Hours 4–18 of `today` (`offset` 0) or of the next day (1), or null when anything is missing. */
export function parseForecast(body: unknown, today: Date, offset = 0): Hour[] | null {
  const hourly = (body as { hourly?: Record<string, unknown[]> } | null)?.hourly;
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
  const date = `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`;
  const hours: Hour[] = [];
  for (let hour = FIRST; hour <= LAST; hour++) {
    const at = (name: string, i = hour) => {
      i += offset * 24;
      const value = hourly?.[name]?.[i];
      return typeof value === "number" && Number.isFinite(value) ? value : NaN;
    };
    // Open-Meteo gives precipitation for the preceding hour, hence `hour + 1`.
    const row = {
      hour,
      temp: at("temperature_2m"),
      chance: at("precipitation_probability", hour + 1),
      mm: at("precipitation", hour + 1),
      code: at("weather_code"),
    };
    if (hourly?.time?.[offset * 24 + hour] !== `${date}T${two(hour)}:00` || Object.values(row).some(Number.isNaN)) return null;
    hours.push({ ...row, day: at("is_day") === 1 });
  }
  return hours;
}

export const decimal = (n: number) => n.toFixed(1).replace(".", ",");
export const degrees = (n: number) => `${Math.round(n) < 0 ? "−" : ""}${Math.abs(Math.round(n))}°`;

/** Why not to ride; empty means ride. */
export function reasons(hours: Hour[]): string[] {
  const between = (from: number, to: number) => hours.filter(({ hour }) => hour >= from && hour < to);
  const found: string[] = [];
  const coldest = between(8, 18).reduce((a, b) => (b.temp < a.temp ? b : a));
  // Not rounded: −0,5° is still warm enough.
  if (coldest.temp <= FROST) found.push(`mróz ${decimal(coldest.temp).replace("-", "−")}° o ${coldest.hour}:00`);
  for (const ride of RIDES) {
    const { chance } = between(ride, ride + 1)[0]!;
    if (chance >= MAX_CHANCE) found.push(`deszcz ${chance}% ${ride}–${ride + 1}`);
    const mm = Math.round(between(ride - DRY_HOURS, ride).reduce((sum, hour) => sum + hour.mm, 0) * 10) / 10;
    if (mm >= WET_MM) found.push(`mokra droga: ${decimal(mm)} mm ${ride - DRY_HOURS}–${ride}`);
  }
  return found;
}

/** Drops drawn for an hour: 0 dry, 1 drizzle, 2 rain, 3 downpour. */
export const drops = (mm: number) => (mm <= 0 ? 0 : mm < 0.5 ? 1 : mm < 2.5 ? 2 : 3);

export type Kind = "clear" | "partly" | "cloud" | "rain" | "snow";

/** WMO weather codes, https://open-meteo.com/en/docs */
export function kind(code: number): Kind {
  if (code <= 1) return "clear";
  if (code === 2) return "partly";
  if (code < 50) return "cloud";
  return (code >= 71 && code <= 77) || code === 85 || code === 86 ? "snow" : "rain";
}

export async function fetchForecast(signal: AbortSignal): Promise<Forecast | null> {
  const response = await fetch(URL, { signal, referrerPolicy: "no-referrer" });
  if (!response.ok) return null;
  const body: unknown = await response.json();
  const now = new Date();
  const today = parseForecast(body, now);
  return today && { today, tomorrow: parseForecast(body, now, 1) };
}
