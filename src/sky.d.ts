import type { Status } from "./player";
import type { Station } from "./stations";

export type SkyState = {
  stations: readonly Station[];
  current: Station | null;
  status: Status;
  favourites: readonly Station[];
  volume: number;
  /** The search panel is open: the clouds run away to the left. */
  search: boolean;
  /** The forecast is open: the clouds leave the middle. */
  clear: boolean;
};

export type Sky = {
  update(state: SkyState): void;
  /** Sets the volume the way a drag of the sun does, with the percentage shown. */
  moveSun(volume: number): void;
  destroy(): void;
};

/** `ios`: the page cannot set the volume, the sun only moves the shadows. */
export function createSky(
  root: HTMLElement,
  options: { ios: boolean; onTap(id: string): void; onFavourite(id: string): void; onVolume(volume: number): void },
): Sky;

export function caption(name: string): string[];
