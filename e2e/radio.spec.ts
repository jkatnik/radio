import { expect, type Page, test as base } from "@playwright/test";

// A minute of silence (8 kHz, 8-bit, mono WAV): every test browser decodes it, unlike MP3 and AAC.
const silence = (() => {
  const size = 8_000 * 60;
  const wav = Buffer.alloc(44 + size, 128);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + size, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8_000, 24);
  wav.writeUInt32LE(8_000, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(size, 40);
  return wav.toString("base64");
})();

const DIRECTORY = "https://de1.api.radio-browser.info/**";
const found = (name: string) => ({ stationuuid: name, name, url_resolved: `https://streams.example/${encodeURIComponent(name)}`, favicon: "", codec: "MP3", hls: 0 });
const directory = (page: Page, names: string[]) => page.route(DIRECTORY, (route) => route.fulfill({ json: names.map(found) }));

// The player uses its real <audio>; only the address is swapped for local sound (or a dead one for `broken`).
const test = base.extend<{ broken: boolean; classic: boolean }>({
  broken: [false, { option: true }],
  classic: [true, { option: true }],
  page: async ({ page, broken, classic }, use) => {
    await page.route((url) => url.protocol === "https:", (route) => route.abort());
    await page.addInitScript(
      ([wav, dead]) => {
        const src = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "src")!;
        const sound = URL.createObjectURL(new Blob([Uint8Array.from(atob(wav as string), (c) => c.charCodeAt(0))], { type: "audio/wav" }));
        Object.defineProperty(HTMLMediaElement.prototype, "src", {
          get: src.get,
          set(value: string) {
            (window as any).__requested = [...((window as any).__requested ?? []), value];
            (window as any).__audio = this;
            src.set!.call(this, dead ? "data:audio/mpeg,dead" : sound);
          },
        });
        HTMLMediaElement.prototype.canPlayType = (mime) => (mime === "audio/mpeg" ? "probably" : "");
      },
      [silence, broken] as const,
    );
    await page.goto("/");
    if (classic) {
      await page.getByRole("button", { name: "Widok lekki" }).click();
      await page.getByRole("button", { name: "Widok klasyczny" }).click();
    }
    await use(page);
  },
});

const player = (page: Page) => page.getByRole("contentinfo");
const station = (page: Page, name: string) => page.getByRole("main").getByRole("button", { name, exact: true });
const section = (page: Page, title: string) => page.locator("section").filter({ has: page.getByRole("heading", { name: title }) });

test("plays, changes and stops a station; remembers the last one without starting it", async ({ page }) => {
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(13);
  await expect(player(page)).toContainText("Wybierz stację");
  await station(page, "TOK FM").click();
  await expect(player(page)).toContainText("TOK FMNa żywo");
  await station(page, "Radio 357").click();
  await expect(player(page)).toContainText("Radio 357Na żywo");
  await player(page).getByRole("button", { name: "Zatrzymaj" }).click();
  await expect(player(page)).toContainText("Zatrzymane");
  expect(await page.evaluate(() => [(window as any).__requested, (window as any).__audio.hasAttribute("src")])).toEqual([
    ["https://radiostream.pl/tuba10-1.mp3", "https://stream.radio357.pl/"],
    false,
  ]);

  await page.reload();
  await expect(player(page)).toContainText("Radio 357Zatrzymane");
  expect(await page.evaluate(() => (window as any).__requested)).toBeUndefined();
});

test("works from the keyboard", async ({ page }) => {
  await station(page, "TOK FM").focus();
  await page.keyboard.press("Enter");
  await expect(player(page).getByRole("status")).toContainText("Na żywo");
  await page.keyboard.press("Tab");
  const heart = page.getByRole("button", { name: "Ulubiona: TOK FM" });
  if (test.info().project.name === "Pixel 7") await expect(heart).toBeFocused(); // Safari skips buttons on Tab by default
  await heart.focus();
  await page.keyboard.press("Enter");
  await expect(section(page, "Ulubione")).toContainText("TOK FM");
  await expect(heart).toBeFocused();
});

test.describe("dead stream", () => {
  test.use({ broken: true });
  test("shows the error with a retry, and can be stopped", async ({ page }) => {
    await page.clock.install();
    await page.reload();
    await station(page, "TOK FM").click();
    await expect(player(page)).toContainText("Łączenie…");
    await expect(async () => {
      await page.clock.runFor(16_000);
      await expect(player(page)).toContainText("Stacja nie odpowiada", { timeout: 100 });
    }).toPass({ timeout: 20_000 });
    await player(page).getByRole("button", { name: "Spróbuj ponownie" }).click();
    await expect(player(page)).toContainText("Łączenie…");
    await player(page).getByRole("button", { name: "Zatrzymaj" }).click();
    await expect(player(page)).toContainText("Zatrzymane");
  });
});

test("favourites, also from the directory, survive a reload without the directory", async ({ page }) => {
  await directory(page, ["Trójka"]);
  await page.getByLabel("Szukaj stacji").fill("trojka");
  await expect(section(page, "Z katalogu")).toContainText("Trójka");
  await page.getByRole("button", { name: "Ulubiona: Trójka" }).click();
  await page.getByLabel("Szukaj stacji").fill("");
  await page.getByRole("button", { name: "Ulubiona: TOK FM" }).click();
  await page.unroute(DIRECTORY);
  await page.reload();
  await expect(section(page, "Ulubione").getByRole("listitem")).toHaveText([/Trójka/, /TOK FM/]);
  await station(page, "Trójka").click();
  await expect(player(page)).toContainText("TrójkaNa żywo");
  await page.getByRole("button", { name: "Ulubiona: TOK FM" }).click();
  await expect(section(page, "Stacje").getByRole("listitem").first()).toContainText("TOK FM");
});

test("search: local at once, then the directory without repeated streams", async ({ page }) => {
  await page.route(DIRECTORY, (route) => route.fulfill({ json: [found("Świat Jazzu"), { ...found("Kopia"), url_resolved: "https://stream.nowyswiat.online/mp3" }] }));
  await page.getByLabel("Szukaj stacji").fill("swiat");
  await expect(section(page, "Stacje").getByRole("listitem")).toHaveText([/Radio Nowy Świat/]);
  await expect(section(page, "Z katalogu").getByRole("listitem")).toHaveText([/Świat Jazzu/]);
});

test("search: nothing found, then the directory down", async ({ page }) => {
  await directory(page, []);
  await page.getByLabel("Szukaj stacji").fill("qqqq");
  await expect(page.getByText("Nie znaleziono stacji")).toBeVisible();
  await page.unroute(DIRECTORY);
  await page.getByLabel("Szukaj stacji").fill("tok");
  await expect(page.getByText("Katalog stacji jest chwilowo niedostępny")).toBeVisible();
  await station(page, "TOK FM").click();
  await expect(player(page)).toContainText("Na żywo");
});

test("search: a late answer to an earlier query is ignored", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(DIRECTORY, async (route) => {
    const params = new URL(route.request().url()).searchParams;
    const name = params.get("name") ?? params.get("tag")!;
    if (name === "stara") await held;
    await route.fulfill({ json: [found(`Wynik ${name}`)] }).catch(() => {});
  });
  const asked = page.waitForRequest(/name=stara/);
  await page.getByLabel("Szukaj stacji").fill("stara");
  await asked;
  await page.getByLabel("Szukaj stacji").fill("nowa");
  await expect(page.getByText("Wynik nowa")).toBeVisible();
  release();
  await page.waitForTimeout(300);
  await expect(page.getByText("Wynik stara")).toHaveCount(0);
});

test("volume is remembered; hidden on iPhone", async ({ page }) => {
  const slider = page.getByRole("slider", { name: "Głośność" });
  if (test.info().project.name === "iPhone 14") return expect(slider).toHaveCount(0);
  await slider.fill("0.4");
  await page.reload();
  await expect(slider).toHaveValue("0.4");
});

test("install offer: prompt or the iPhone way, quiet for 30 days after dismissal", async ({ page }) => {
  const offer = page.getByRole("complementary", { name: "Radio na ekranie głównym" });
  const ios = test.info().project.name === "iPhone 14";
  const offerInstall = () =>
    page.evaluate(() => {
      const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
        prompt: async () => void ((window as any).__prompted = true),
        userChoice: Promise.resolve({ outcome: "dismissed" }),
      });
      window.dispatchEvent(event);
    });
  if (ios) {
    await expect(offer).toContainText("Udostępnij → Do ekranu początkowego");
  } else {
    await expect(offer).toHaveCount(0);
    await offerInstall();
    await offer.getByRole("button", { name: "Zainstaluj" }).click();
    expect(await page.evaluate(() => (window as any).__prompted)).toBe(true);
    await offerInstall();
  }
  await offer.getByRole("button", { name: "Nie teraz" }).click();
  await page.reload();
  if (!ios) await offerInstall();
  await expect(offer).toHaveCount(0);
  await page.evaluate(() => localStorage.setItem("radio.install-dismissed", String(Date.now() - 31 * 86_400_000)));
  await page.reload();
  if (!ios) await offerInstall();
  await expect(offer).toBeVisible();
});

test("no install offer inside the installed app", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  await page.reload();
  await page.evaluate(() => window.dispatchEvent(Object.assign(new Event("beforeinstallprompt"), { prompt: async () => {} })));
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(13);
  await expect(page.getByRole("complementary")).toHaveCount(0);
});

test.describe("animated view", () => {
  test.use({ classic: false });
  const cloud = (page: Page, name: string, action = "Włącz") => page.getByRole("group", { name: "Stacje" }).getByRole("button", { name: new RegExp(`^${action}: ${name}`) });
  const status = (page: Page) => page.getByRole("status").first();
  const search = (page: Page) => page.getByRole("button", { name: "Szukaj stacji" });
  const panel = (page: Page) => page.getByRole("dialog", { name: "Lista stacji" });

  test("a tap on a cloud plays it, changes the station and stops it", async ({ page }) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    await cloud(page, "TOK FM").click();
    await expect(status(page)).toHaveText("TOK FM: Na żywo");
    await cloud(page, "Radio 357").click();
    await expect(status(page)).toHaveText("Radio 357: Na żywo");
    await cloud(page, "Radio 357", "Zatrzymaj").click();
    await expect(status(page)).toHaveText("Radio 357: Zatrzymane");
    await page.getByRole("button", { name: "Ulubiona: Radio 357" }).first().click();
    await expect(cloud(page, "Radio 357, ulubiona")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("search: finds a station in the directory, plays it as a cloud; Escape closes", async ({ page }) => {
    await directory(page, ["<img src=x onerror=window.__xss=1>"]);
    await search(page).click();
    const input = panel(page).getByRole("searchbox");
    await expect(input).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(panel(page)).toBeHidden();
    await search(page).click();
    await input.fill("img");
    await expect(panel(page).getByRole("heading", { name: "Z katalogu" })).toBeVisible();
    await panel(page).getByRole("button", { name: /^<img/ }).click();
    await expect(panel(page)).toBeHidden();
    await expect(status(page)).toContainText("Na żywo");
    await expect(cloud(page, "<img", "Zatrzymaj")).toBeVisible();
    expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
  });

  test("the chosen view is remembered and the music plays through the switch", async ({ page }) => {
    await cloud(page, "TOK FM").click();
    await expect(status(page)).toHaveText("TOK FM: Na żywo");
    await page.getByRole("button", { name: "Widok lekki" }).click();
    await page.getByRole("button", { name: "Widok klasyczny" }).click();
    await expect(player(page)).toContainText("TOK FMNa żywo");
    expect(await page.evaluate(() => (window as any).__requested.length)).toBe(1);
    await page.reload();
    await expect(player(page)).toContainText("TOK FMZatrzymane");
    await page.getByRole("button", { name: "Widok animowany" }).click();
    await page.reload();
    await expect(cloud(page, "TOK FM")).toBeVisible();
  });

  test("?skin= forces a view, but does not change the remembered one", async ({ page }) => {
    const toLight = page.getByRole("button", { name: "Widok lekki" });
    const toClassic = page.getByRole("button", { name: "Widok klasyczny" });
    const toAnimated = page.getByRole("button", { name: "Widok animowany" });
    await page.goto("/?skin=classic");
    await expect(toAnimated).toBeVisible();
    await page.goto("/?skin=unknown");
    await toLight.click();
    await toClassic.click();
    await page.goto("/?skin=clouds");
    await expect(toLight).toBeVisible();
    await page.goto("/?skin=light");
    await expect(toClassic).toBeVisible();
    await page.goto("/");
    await expect(toAnimated).toBeVisible();
  });

  test("one switch cycles the views and never moves", async ({ page }) => {
    const corner = async () => (await page.locator(".view-switch").boundingBox())!;
    const first = await corner();
    for (const next of ["Widok lekki", "Widok klasyczny", "Widok animowany"]) {
      await page.getByRole("button", { name: next }).click();
      expect(await corner()).toEqual(first);
    }
  });

  test("the sun sets the volume; on iPhone it does not", async ({ page }) => {
    const slider = page.getByRole("slider", { name: "Głośność" });
    if (test.info().project.name === "iPhone 14") return expect(slider).toHaveCount(0);
    await expect(slider).toHaveValue("1");
    const sun = (await page.locator("[data-part=note]").boundingBox())!;
    const y = sun.y + sun.height / 2;
    await page.mouse.move(sun.x + sun.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(sun.x - 60, y, { steps: 5 });
    await page.mouse.up();
    const volume = Number(await slider.inputValue());
    expect(volume).toBeGreaterThan(0.2);
    expect(volume).toBeLessThan(0.9);
    await page.locator("[data-part=note]").click();
    await expect(slider).toHaveValue("0");
    await page.reload();
    await expect(slider).toHaveValue("0");
  });

  test("works with less motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await cloud(page, "TOK FM").click();
    await expect(status(page)).toHaveText("TOK FM: Na żywo");
  });
});

test.describe("light view", () => {
  test.use({ classic: false });
  test("plays, favours and finds stations, and nothing in it moves", async ({ page }) => {
    await page.getByRole("button", { name: "Widok lekki" }).click();
    const cloud = (name: string) => page.getByRole("main").getByRole("button", { name, exact: true });
    await cloud("TOK FM").click();
    await expect(page.getByRole("contentinfo")).toContainText("TOK FMNa żywo");
    await expect(cloud("TOK FM")).toHaveAttribute("aria-current", "true");
    await page.getByRole("button", { name: "Ulubiona: Radio 357" }).click();
    await expect(page.getByRole("main").getByRole("listitem").first()).toContainText("Radio 357");
    await directory(page, ["Trójka"]);
    await page.getByLabel("Szukaj stacji").fill("trojka");
    await expect(cloud("Trójka")).toBeVisible();
    await page.getByLabel("Szukaj stacji").fill("");
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity).length)).toBe(0);
    if (test.info().project.name !== "iPhone 14") {
      await page.getByRole("slider", { name: "Głośność" }).fill("0.3");
      expect(await page.evaluate(() => (window as any).__audio.volume)).toBeCloseTo(0.3);
    }
    await page.reload();
    await expect(page.getByRole("button", { name: "Widok klasyczny" })).toBeVisible();
  });
});

test.describe("bike weather", () => {
  test.use({ classic: false });
  const forecast = (page: Page) => {
    const column = (value: (i: number) => unknown) => Array.from({ length: 48 }, (_, i) => value(i));
    return page.route("https://api.open-meteo.com/**", (route) =>
      route.fulfill({
        json: {
          hourly: {
            time: column((i) => `2026-12-${15 + Math.floor(i / 24)}T${String(i % 24).padStart(2, "0")}:00`),
            temperature_2m: column(() => 3),
            precipitation_probability: column((i) => (i === 17 ? 40 : 5)),
            precipitation: column((i) => (i === 17 ? 1.4 : 0)),
            weather_code: column((i) => (i === 10 ? 61 : 0)),
            is_day: column(() => 1),
          },
        },
      }),
    );
  };
  const van = (page: Page) => page.getByRole("button", { name: /^(Bus: .*Prognoza|Pogoda na auto$)/ });
  const strip = (page: Page) => page.getByRole("dialog", { name: "Prognoza" });

  test("a vehicle opens and closes the forecast, in every view", async ({ page }) => {
    await forecast(page);
    await page.clock.setFixedTime(new Date(2026, 11, 15, 7));
    await page.reload();
    for (const next of ["Widok lekki", "Widok klasyczny", "Widok animowany"]) {
      await expect(strip(page)).toBeHidden();
      await van(page).click();
      await expect(strip(page)).toContainText("deszcz 40% 16–17");
      await expect(strip(page).getByRole("img", { name: "10:00: deszcz" })).toBeVisible();
      await expect(strip(page).getByRole("img", { name: "14:00: bezchmurnie" })).toBeVisible();
      await strip(page).getByRole("button", { name: "Jutro" }).click();
      await expect(strip(page).locator("p")).toHaveCount(0);
      await strip(page).getByRole("button", { name: "Dziś" }).click();
      // The vehicle lies under the backdrop: a tap there closes the strip, as a second tap on it does.
      const box = (await van(page).boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await expect(strip(page)).toBeHidden();
      await page.getByRole("button", { name: next }).click();
      if (next === "Widok klasyczny") await expect(van(page)).toHaveText("Pogoda na auto");
    }
  });

  test("the badge sits in the bottom right corner and drives only when motion is welcome", async ({ page }) => {
    await forecast(page);
    await page.clock.setFixedTime(new Date(2026, 11, 15, 7));
    await page.reload();
    const size = page.viewportSize()!;
    const box = (await van(page).boundingBox())!;
    expect([size.width - box.x - box.width, size.height - box.y - box.height]).toEqual([12, 12]);
    const running = () => van(page).evaluate((button) => button.getAnimations({ subtree: true }).length);
    expect(await running()).toBeGreaterThan(0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await running()).toBe(0);
    await page.getByRole("button", { name: "Szukaj stacji" }).click();
    await expect(van(page)).toBeHidden();
  });

  test("the clouds leave the middle for the forecast and come back", async ({ page }) => {
    await forecast(page);
    await page.clock.setFixedTime(new Date(2026, 11, 15, 7));
    await page.reload();
    const size = page.viewportSize()!;
    // How many clouds have their centre in the middle half of the screen's height.
    const inTheMiddle = () =>
      page.locator(".sky-cloud:not([hidden])").evaluateAll((clouds, height) => clouds.filter((cloud) => {
        const { top, bottom } = cloud.getBoundingClientRect();
        return Math.abs((top + bottom) / 2 - height / 2) < height / 5;
      }).length, size.height);
    await page.clock.runFor(100);
    const before = await inTheMiddle();
    expect(before).toBeGreaterThan(0);
    await van(page).click();
    await expect.poll(inTheMiddle).toBe(0);
    await page.keyboard.press("Escape");
    await expect.poll(inTheMiddle).toBe(before);
  });

  test("the vehicle stays at any hour", async ({ page }) => {
    await forecast(page);
    for (const when of [new Date(2026, 11, 15, 22), new Date(2026, 11, 15, 2)]) {
      await page.clock.setFixedTime(when);
      await page.reload();
      await expect(van(page)).toBeVisible();
    }
  });
});
