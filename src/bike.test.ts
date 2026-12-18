import { expect, test } from "vitest";
import { drops, type Hour, inWindow, kind, parseForecast, reasons } from "./bike";

const day = (change: (hour: Hour) => Partial<Hour> = () => ({})) =>
  Array.from({ length: 15 }, (_, i) => {
    const hour = { hour: i + 4, temp: 1, chance: 10, mm: 0, code: 0, day: true };
    return { ...hour, ...change(hour) };
  });

test("ride: above −1° all day, little chance of rain on the way", () => {
  expect(reasons(day())).toEqual([]);
  expect(reasons(day(() => ({ temp: -0.9 })))).toEqual([]);
  // Outside the hours that count.
  expect(reasons(day(({ hour }) => ({ temp: hour < 8 || hour > 17 ? -5 : 1, chance: hour === 8 || hour === 16 ? 14 : 90 })))).toEqual([]);
});

test("van: frost, rain or a wet road", () => {
  expect(reasons(day(({ hour }) => (hour === 17 ? { temp: -1 } : {})))).toEqual(["mróz −1,0° o 17:00"]);
  expect(reasons(day(({ hour }) => (hour === 16 ? { chance: 15 } : {})))).toEqual(["deszcz 15% 16–17"]);
  expect(reasons(day(({ hour }) => (hour >= 4 && hour < 7 ? { mm: 1 } : {})))).toEqual(["mokra droga: 3,0 mm 4–8"]);
  expect(reasons(day(({ hour }) => (hour >= 12 && hour < 16 ? { mm: 0.1 } : {})))).toEqual([]);
  expect(reasons(day(({ hour }) => (hour >= 8 && hour < 12 ? { mm: 2 } : {})))).toEqual([]);
});

test("window: weekdays 5:00–9:00", () => {
  const at = (date: number, hour: number, minute = 0) => inWindow(new Date(2026, 11, date, hour, minute));
  expect([at(15, 5), at(15, 8, 59), at(15, 4, 59), at(15, 9), at(19, 7), at(20, 7)]).toEqual([true, true, false, false, false, false]);
});

const TODAY = new Date(2026, 11, 15);
const body = () => {
  const column = (value: (i: number) => unknown) => Array.from({ length: 48 }, (_, i) => value(i));
  return {
    hourly: {
      time: column((i) => `2026-12-${15 + Math.floor(i / 24)}T${String(i % 24).padStart(2, "0")}:00`),
      temperature_2m: column((i) => i),
      precipitation_probability: column((i) => i),
      precipitation: column(() => 0),
      weather_code: column(() => 3),
      is_day: column(() => 1),
    },
  };
};

test("forecast: rain belongs to the hour it starts in; anything missing gives nothing", () => {
  expect(parseForecast(body(), TODAY)![4]).toEqual({ hour: 8, temp: 8, chance: 9, mm: 0, code: 3, day: true });
  const gap = body();
  gap.hourly.precipitation_probability[10] = null;
  for (const bad of [null, {}, "x", gap]) expect(parseForecast(bad, TODAY)).toBeNull();
  expect(parseForecast(body(), TODAY, 1)![0]).toMatchObject({ hour: 4, temp: 28, chance: 29 });
  expect(parseForecast(body(), new Date(2026, 11, 14))).toBeNull();
});

test("drops: drizzle, rain, downpour", () => {
  expect([0, 0.1, 0.5, 2.4, 2.5].map(drops)).toEqual([0, 1, 2, 2, 3]);
});

test("weather codes", () => {
  expect([0, 1, 2, 3, 45, 61, 71, 80, 86, 95].map(kind)).toEqual(["clear", "clear", "partly", "cloud", "cloud", "rain", "snow", "rain", "snow", "rain"]);
});
