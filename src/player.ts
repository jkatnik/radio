import type { Station } from "./stations";

export type Status = "stopped" | "connecting" | "playing" | "error";
export type PlayerState = { status: Status; station: Station | null };

export const RETRY_DELAYS_MS = [1_000, 2_000, 5_000, 10_000, 15_000];
export const STALL_MS = 10_000;
/** A paused stream may keep downloading (desktop Chrome: about 1 MB a minute), so it is dropped after this time. */
export const PAUSE_LIMIT_MS = 15 * 60_000;
/** Seconds of sound after which a connection counts as good and the retries start over. */
const STABLE_S = 10;

/** One live stream on one <audio>. `wanted` is the user's intent: while true, a broken stream is reconnected. */
export function createPlayer(audio: HTMLAudioElement, initial: Station | null = null) {
  let state: PlayerState = { status: "stopped", station: initial };
  let wanted = false;
  let failures = 0;
  let connection = 0;
  let stallTimer: ReturnType<typeof setTimeout> | undefined;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let pauseTimer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();

  function set(status: Status, station = state.station) {
    if (status === state.status && station === state.station) return;
    state = { status, station };
    listeners.forEach((listener) => listener());
  }

  function clearTimers() {
    clearTimeout(stallTimer);
    clearTimeout(retryTimer);
    clearTimeout(pauseTimer);
    retryTimer = undefined;
  }

  function watchForStall() {
    clearTimeout(stallTimer);
    stallTimer = setTimeout(reconnect, STALL_MS);
  }

  /** Dropping the source closes the connection; pause() alone would keep buffering old sound. */
  function disconnect() {
    connection++;
    clearTimers();
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }

  function connect(station: Station) {
    clearTimers();
    const current = ++connection;
    set("connecting", station);
    watchForStall();
    audio.src = station.url;
    audio.play().catch((error: unknown) => {
      if (current !== connection) return;
      // Playback blocked without a user gesture: retrying cannot help.
      if (error instanceof DOMException && error.name === "NotAllowedError") stop();
      else reconnect();
    });
  }

  function reconnect() {
    // A failure is reported twice (error event and play() rejection): the pending retry covers both.
    if (!wanted || !state.station || retryTimer !== undefined || state.status === "error") return;
    const station = state.station;
    const delay = RETRY_DELAYS_MS[failures++];
    disconnect();
    if (delay === undefined) return set("error");
    set("connecting");
    retryTimer = setTimeout(() => connect(station), delay);
  }

  function play(station = state.station) {
    if (!station) return;
    wanted = true;
    failures = 0;
    connect(station);
  }

  function stop() {
    wanted = false;
    disconnect();
    set("stopped");
  }

  /** Like stop(), but keeps the paused source: without one the system removes its media controls, and "play" with them. */
  function pause() {
    wanted = false;
    connection++;
    clearTimers();
    audio.pause();
    pauseTimer = setTimeout(stop, PAUSE_LIMIT_MS);
    set("stopped");
  }

  audio.addEventListener("error", reconnect);
  audio.addEventListener("ended", reconnect);
  audio.addEventListener("timeupdate", () => {
    if (!wanted || retryTimer !== undefined || audio.paused || audio.currentTime === 0) return;
    watchForStall();
    if (audio.currentTime > STABLE_S) failures = 0;
    set("playing");
  });
  audio.addEventListener("pause", () => {
    // Not ours (stop() and pause() clear `wanted`; a new play() or a retry is already under way): a phone call, unplugged headphones…
    if (wanted && audio.paused && !audio.ended && retryTimer === undefined && state.status !== "error") pause();
  });
  addEventListener("online", () => {
    if (wanted && (state.status === "error" || retryTimer !== undefined)) play();
  });

  return {
    play,
    pause,
    stop,
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export type Player = ReturnType<typeof createPlayer>;

/** Lock screen, headphone buttons, media keys. */
export function connectMediaSession(player: Player): void {
  if (!("mediaSession" in navigator)) return;
  const session = navigator.mediaSession;
  session.setActionHandler("play", () => player.play());
  session.setActionHandler("pause", () => player.pause());
  session.setActionHandler("stop", () => player.stop());
  const update = () => {
    const { status, station } = player.getState();
    session.playbackState = status === "connecting" || status === "playing" ? "playing" : station ? "paused" : "none";
    if (station && session.metadata?.title !== station.name) {
      session.metadata = new MediaMetadata({
        title: station.name,
        artist: "Radio na żywo",
        artwork: [{ src: station.logo ?? "/icon-512.png" }],
      });
    }
  };
  player.subscribe(update);
  update();
}

/** iOS keeps the volume to its hardware buttons and ignores the page. */
export function canSetVolume(audio: HTMLAudioElement, ios: boolean): boolean {
  if (ios) return false;
  const before = audio.volume;
  audio.volume = 0.5;
  const works = audio.volume === 0.5;
  audio.volume = before;
  return works;
}
