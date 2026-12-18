// Asks every built-in station for its stream, all at once. Run by hand: a broadcaster's outage must not block a deploy.
import { BUILTIN } from "../src/stations.ts";

const results = await Promise.all(
  BUILTIN.map(async ({ name, url }) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    try {
      const response = await fetch(url, { signal: controller.signal });
      const type = response.headers.get("content-type") ?? "";
      // The first bytes must arrive too, not just the headers.
      const chunk = await response.body?.getReader().read();
      const ok = response.ok && type.startsWith("audio/") && response.url.startsWith("https:") && !!chunk?.value?.length;
      return { ok, line: `${response.status} ${type}`, name };
    } catch (error) {
      return { ok: false, line: String(error), name };
    } finally {
      clearTimeout(timer);
      controller.abort();
    }
  }),
);
for (const { ok, name, line } of results) console.log(`${ok ? "OK " : "ERR"} ${name.padEnd(18)} ${line}`);
process.exit(results.every(({ ok }) => ok) ? 0 : 1);
