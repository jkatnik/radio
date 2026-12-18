import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { canSetVolume, connectMediaSession, createPlayer, PAUSE_LIMIT_MS, RETRY_DELAYS_MS, STALL_MS } from "./player";

const A = { id: "a", name: "Stacja A", url: "https://a.example/live" };
const B = { id: "b", name: "Stacja B", url: "https://b.example/live" };

class FakeAudio extends EventTarget {
  src = "";
  paused = true;
  ended = false;
  currentTime = 0;
  volume = 1;
  plays: string[] = [];
  reject: ((error: unknown) => void)[] = [];
  play() {
    this.paused = false;
    this.currentTime = 0;
    this.plays.push(this.src);
    return new Promise<void>((_, reject) => this.reject.push(reject));
  }
  pause() {
    if (this.paused) return;
    this.paused = true;
    // Browsers deliver the event later, after the code that paused has finished.
    queueMicrotask(() => this.dispatchEvent(new Event("pause")));
  }
  removeAttribute() {
    this.src = "";
  }
  load() {}
  progress(seconds: number) {
    this.currentTime = seconds;
    this.dispatchEvent(new Event("timeupdate"));
  }
  fail() {
    this.dispatchEvent(new Event("error"));
  }
}

let audio: FakeAudio;
let player: ReturnType<typeof createPlayer>;
let page: EventTarget;
const status = () => player.getState().status;

beforeEach(() => {
  vi.useFakeTimers();
  page = new EventTarget();
  vi.stubGlobal("addEventListener", page.addEventListener.bind(page));
  audio = new FakeAudio();
  player = createPlayer(audio as unknown as HTMLAudioElement);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function exhaustRetries() {
  audio.fail();
  for (const delay of RETRY_DELAYS_MS) {
    await vi.advanceTimersByTimeAsync(delay);
    audio.fail();
  }
}

test("connects, plays and drops the stream on stop", async () => {
  player.play(A);
  expect(status()).toBe("connecting");
  audio.progress(0.3);
  expect(status()).toBe("playing");
  player.stop();
  await vi.advanceTimersByTimeAsync(60_000);
  expect(player.getState()).toEqual({ status: "stopped", station: A });
  expect(audio.src).toBe("");
  player.play();
  expect(audio.plays).toEqual([A.url, A.url]);
});

test("changing the station ignores the previous one's failure", async () => {
  player.play(A);
  player.play(B);
  audio.reject[0]!(new DOMException("", "AbortError"));
  await vi.advanceTimersByTimeAsync(0);
  audio.progress(1);
  expect(player.getState()).toEqual({ status: "playing", station: B });
  expect(audio.plays).toEqual([A.url, B.url]);
});

test("reconnects after a failure reported twice, once", async () => {
  player.play(A);
  audio.progress(20);
  audio.fail();
  audio.reject[0]!(new DOMException("", "NotSupportedError"));
  expect(status()).toBe("connecting");
  await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0]!);
  expect(audio.plays).toHaveLength(2);
  audio.progress(1);
  expect(status()).toBe("playing");
});

test("reconnects when the sound stalls or the stream ends", async () => {
  player.play(A);
  audio.progress(1);
  await vi.advanceTimersByTimeAsync(STALL_MS + RETRY_DELAYS_MS[0]!);
  expect(audio.plays).toHaveLength(2);
  audio.progress(1);
  audio.ended = true;
  audio.pause();
  await vi.advanceTimersByTimeAsync(0);
  audio.dispatchEvent(new Event("ended"));
  expect(status()).toBe("connecting");
});

test("gives up after the last retry; the network coming back tries again", async () => {
  player.play(A);
  await exhaustRetries();
  expect(status()).toBe("error");
  await vi.advanceTimersByTimeAsync(120_000);
  expect(audio.plays).toHaveLength(1 + RETRY_DELAYS_MS.length);
  page.dispatchEvent(new Event("online"));
  expect(status()).toBe("connecting");
});

test("a stream that keeps breaking right after it starts also runs out of retries", async () => {
  player.play(A);
  for (const delay of RETRY_DELAYS_MS) {
    audio.progress(1);
    audio.fail();
    await vi.advanceTimersByTimeAsync(delay);
  }
  audio.progress(1);
  audio.fail();
  expect(status()).toBe("error");
});

test("stopping during the retries cancels them, also for a returning network", async () => {
  player.play(A);
  audio.fail();
  player.stop();
  page.dispatchEvent(new Event("online"));
  await vi.advanceTimersByTimeAsync(60_000);
  expect(status()).toBe("stopped");
  expect(audio.plays).toHaveLength(1);
});

test("an interruption by the system stops without reconnecting", async () => {
  player.play(A);
  audio.progress(1);
  audio.pause();
  await vi.advanceTimersByTimeAsync(60_000);
  expect(status()).toBe("stopped");
  expect(audio.src).toBe(A.url);
  expect(audio.plays).toHaveLength(1);
});

test("a long pause drops the stream, a resumed one does not", async () => {
  player.play(A);
  audio.progress(1);
  player.pause();
  player.play();
  audio.progress(1);
  for (let ms = 0; ms < PAUSE_LIMIT_MS; ms += 5_000) {
    await vi.advanceTimersByTimeAsync(5_000);
    audio.progress(audio.currentTime + 5);
  }
  expect(status()).toBe("playing");
  player.pause();
  await vi.advanceTimersByTimeAsync(PAUSE_LIMIT_MS - 1);
  expect(audio.src).toBe(A.url);
  await vi.advanceTimersByTimeAsync(1);
  expect(audio.src).toBe("");
  expect(status()).toBe("stopped");
});

test("blocked playback stops without retries", async () => {
  player.play(A);
  audio.reject[0]!(new DOMException("", "NotAllowedError"));
  await vi.advanceTimersByTimeAsync(60_000);
  expect(status()).toBe("stopped");
  expect(audio.plays).toHaveLength(1);
});

test("media session shows the station and controls the player", () => {
  const handlers: Record<string, () => void> = {};
  const session = { metadata: null as { title: string } | null, playbackState: "", setActionHandler: (name: string, run: () => void) => (handlers[name] = run) };
  vi.stubGlobal("navigator", { mediaSession: session });
  vi.stubGlobal("MediaMetadata", class { title: string; constructor(init: { title: string }) { this.title = init.title; } });
  connectMediaSession(player);
  expect(session.playbackState).toBe("none");
  player.play(A);
  expect(session.metadata?.title).toBe("Stacja A");
  expect(session.playbackState).toBe("playing");
  handlers.pause!();
  expect(status()).toBe("stopped");
  expect(session.playbackState).toBe("paused");
  // A paused source stays, or the system would drop its controls; "play" connects again, so the sound is live.
  expect([audio.paused, audio.src]).toEqual([true, A.url]);
  handlers.play!();
  expect(status()).toBe("connecting");
  expect(audio.plays).toEqual([A.url, A.url]);
  handlers.stop!();
  expect(audio.src).toBe("");
});

test("volume control is offered only where it works", () => {
  const stuck = Object.defineProperty({}, "volume", { get: () => 1, set: () => {} }) as HTMLAudioElement;
  expect(canSetVolume(stuck, false)).toBe(false);
  expect(canSetVolume(audio as unknown as HTMLAudioElement, true)).toBe(false);
  expect(canSetVolume(audio as unknown as HTMLAudioElement, false)).toBe(true);
  expect(audio.volume).toBe(1);
});
