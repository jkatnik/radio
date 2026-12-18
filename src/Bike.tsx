import { type SVGProps, useEffect, useState } from "react";
import "./bike.css";
import { decimal, degrees, fetchForecast, type Forecast, type Hour, type Kind, kind, level, LEVELS, reasons, RIDES } from "./bike";

const REFRESH = 30 * 60_000;
/** The forecast, asked for again every half an hour; null until it comes. */
export function useForecast(): Forecast | null {
  const [forecast, setForecast] = useState<Forecast | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    let asked = 0;
    let day = 0;
    function tick() {
      const now = new Date();
      // A new day does not wait for the half hour.
      if (now.getTime() - asked < REFRESH && now.getDate() === day) return;
      asked = now.getTime();
      day = now.getDate();
      fetchForecast(controller.signal)
        .catch(() => null)
        .then((result) => {
          if (controller.signal.aborted) return;
          if (!result) asked = 0; // try again in a minute
          setForecast(result);
        });
    }
    tick();
    const timer = setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return forecast;
}

/** A red motorcycle when the weather allows it, a silver van when not. A tap opens the forecast. */
export function Bike({ forecast, onOpen, words }: { forecast: Forecast | null; onOpen?: (open: boolean) => void; /** A button with words instead of the drawing. */ words?: boolean }) {
  const [next, setNext] = useState(false);
  if (!forecast) return null;
  const today = reasons(forecast.today);
  const label = today.length ? "Bus: pogoda nie pozwala na rower" : "Motocykl: pogoda pozwala na rower";
  const hours = (next && forecast.tomorrow) || forecast.today;
  const why = reasons(hours);
  return (
    <div className="bike">
      <button type="button" popoverTarget="bike-forecast" aria-label={words ? undefined : `${label}. Prognoza`}>
        {words ? (
          `Pogoda na ${today.length ? "auto" : "moto"}`
        ) : (
          <>
            {today.length ? <Van /> : <Motorcycle />}
            <span className="road" aria-hidden="true" />
          </>
        )}
      </button>
      <div id="bike-forecast" popover="auto" role="dialog" aria-label="Prognoza" onToggle={(event) => onOpen?.(event.newState === "open")}>
        {forecast.tomorrow && (
          <div className="days">
            {["Dziś", "Jutro"].map((day, i) => (
              <button key={day} type="button" aria-pressed={next === (i === 1)} onClick={() => setNext(i === 1)}>
                {day}
              </button>
            ))}
          </div>
        )}
        {why.length > 0 && <p>{why.join(" · ")}</p>}
        <Chart hours={hours} ride={why.length ? Van : Motorcycle} />
        <a className="source" href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Open-Meteo
        </a>
      </div>
    </div>
  );
}

const x = (i: number) => 12.5 + i * 25;
// The foot of the rain bars and the height of one level of the scale.
const BASE = 208;
const STEP = 16;

/** The day as a landscape: weather in the sky, temperature as hills, the road below them, then the rain on a named scale. */
function Chart({ hours, ride: Ride }: { hours: Hour[]; ride: typeof Van }) {
  const temps = hours.map(({ temp }) => temp);
  const low = Math.min(...temps);
  const span = Math.max(Math.max(...temps) - low, 4);
  const tempY = (temp: number) => 100 - ((temp - low) / span) * 48;
  // A smooth ridge through the hourly values.
  const ridge = temps.map((temp, i) => (i ? `C${x(i) - 12.5} ${tempY(temps[i - 1]!)} ${x(i) - 12.5} ${tempY(temp)} ${x(i)} ${tempY(temp)}` : `M0 ${tempY(temp)}H${x(0)}`)).join("") + "H375";
  return (
    <svg className="chart" viewBox="-36 0 411 258" role="group" aria-label="Prognoza godzinowa">
      <path className="hills" d={`${ridge}V140H0z`} />
      <path className="ridge" d={ridge} />
      <rect className="lane" y="132" width="375" height="16" />
      <path className="dashes" d="M0 140H375" />
      {LEVELS.map((name, i) => (
        <g key={name}>
          <path className="scale" d={`M0 ${BASE - (i + 1) * STEP}H375`} />
          <text className="row" x="-35" y={BASE - (i + 1) * STEP + 3}>
            {name}
          </text>
        </g>
      ))}
      <path className="base" d={`M0 ${BASE}H375`} />
      {hours.map(({ hour, temp, chance, mm, code, day }, i) => (
        <g key={hour}>
          {RIDES.includes(hour) && (
            <>
              <rect className="ride" x={x(i) - 12.5} y="150" width="25" height="106" rx="8" />
              <Ride x={x(i) - 19} y={117} width={38} height={26} />
            </>
          )}
          {mm > 0 && <rect className={`fall level-${level(mm)}`} x={x(i) - 7} y={BASE - level(mm) * STEP} width="14" height={level(mm) * STEP} rx="2" />}
          {/* Numbers in every second column only, the rides among them. */}
          <g className={i % 2 ? "odd" : undefined}>
            <Weather at={hour} kind={kind(code)} day={day} transform={`translate(${x(i)} 16) scale(.8)`} />
            <text x={x(i)} y={tempY(temp) - 7}>
              {degrees(temp)}
            </text>
            {mm > 0 && (
              <text className="wet" x={x(i)} y="217">
                {decimal(mm)}
              </text>
            )}
            {chance > 0 && (
              <text className="wet" x={x(i)} y="236">
                {chance}%
              </text>
            )}
            <text x={x(i)} y="252">
              {hour}
            </text>
          </g>
        </g>
      ))}
    </svg>
  );
}

const NAMES: Record<Kind, string> = { clear: "bezchmurnie", partly: "częściowe zachmurzenie", cloud: "chmury", rain: "deszcz", snow: "śnieg" };
const SUN = (
  <g className="sun">
    <circle r="7" />
    <path d="M0-13v3M0 10v3M-13 0h3M10 0h3M-9-9l2 2M7 7l2 2M-9 9l2-2M7-7l2-2" />
  </g>
);
const MOON = <path className="moon" d="M2-10a10 10 0 1 0 9 13 8 8 0 0 1-9-13z" />;
const CLOUD = <path className="cloud" d="M-9 8a6 6 0 0 1 0-12 8 8 0 0 1 15-1 6.5 6.5 0 0 1 2 13z" />;

function Weather({ at, kind, day, transform }: { at: number; kind: Kind; day: boolean; transform: string }) {
  return (
    <g role="img" aria-label={`${at}:00: ${NAMES[kind]}`} data-kind={kind} transform={transform}>
      {kind === "clear" && (day ? SUN : MOON)}
      {kind === "partly" && <g transform="translate(5 -4) scale(.75)">{day ? SUN : MOON}</g>}
      {kind !== "clear" && CLOUD}
      {kind === "rain" && <path className="drops" d="M-6 11l-2 5M0 11l-2 5M6 11l-2 5" />}
      {kind === "snow" && <path className="flakes" d="M-6 14h.1M0 12h.1M6 14h.1" />}
    </g>
  );
}

/** A wheel; its spokes turn in the animated view. */
const Wheel = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill="#1c2333" />
    <circle r={r * 0.62} fill="#dfe5ee" />
    <g className="spokes" stroke="#6b7688" strokeWidth="4" strokeLinecap="round">
      <path d={`M0 ${-r * 0.55}V${r * 0.55}M${-r * 0.48} ${-r * 0.28}L${r * 0.48} ${r * 0.28}M${-r * 0.48} ${r * 0.28}L${r * 0.48} ${-r * 0.28}`} />
    </g>
    <circle r={r * 0.16} fill="#1c2333" />
  </g>
);

/** Exhaust: three little clouds behind the vehicle, seen only when it moves. */
const Puffs = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`} fill="#fff">
    {[0, 1, 2].map((i) => (
      <circle key={i} className="puff" r="9" style={{ animationDelay: `${i * 0.4}s` }} />
    ))}
  </g>
);

/** Schematic drawings, after a Ducati Monster and a VW T4; no logos. */
const Motorcycle = (box: SVGProps<SVGSVGElement>) => (
  <svg {...box} viewBox="-24 0 268 154" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round" fill="none">
    <Puffs x={6} y={100} />
    <g className="body">
      <path d="M197 105 162 27" stroke="#e0b43a" strokeWidth="11" />
      <path d="M45 105 108 92" stroke="#59616b" strokeWidth="10" />
      <path d="M86 68h66l-13 42h-40z" fill="#3a4256" stroke="#1c2333" strokeWidth="3" />
      <path d="M97 80h40M99 90h36M101 100h32" stroke="#8b94a7" strokeWidth="3" />
      <path d="M112 110q-26 12-50 0l-34-14" stroke="#c9d0da" strokeWidth="9" />
      <path d="M75 62 150 40 108 95 150 68 92 62" stroke="#c81616" strokeWidth="6" />
      <path d="M92 54q12-34 48-31 26 3 32 22l-38 17zM94 54Q66 62 26 45q24-7 38-3z" fill="#e32222" stroke="#8f0f0f" strokeWidth="3" />
      <path d="M108 37q14-10 32-7" stroke="#ff9a9a" strokeWidth="5" />
      <path d="M38 40q30 9 58 5l-6 10q-28 1-52-15z" fill="#1c2333" />
      <circle cx="171" cy="37" r="14" fill="#fff6c9" stroke="#1c2333" strokeWidth="5" />
      <path d="M161 27 150 8h-18" stroke="#1c2333" strokeWidth="7" />
    </g>
    <Wheel x={45} y={108} r={40} />
    <Wheel x={197} y={108} r={40} />
  </svg>
);

const Van = (box: SVGProps<SVGSVGElement>) => (
  <svg {...box} viewBox="-24 0 308 172" aria-hidden="true" strokeLinejoin="round">
    <Puffs x={6} y={138} />
    <g className="body">
      <path d="M8 140V30Q8 12 28 12h140q16 0 27 16l27 42 30 10q10 4 10 16v44q0 8-8 8H16q-8 0-8-8z" fill="#d3d9e1" stroke="#4d5667" strokeWidth="5" />
      <path d="M11 112h256v31q0 5-6 5H17q-6 0-6-5z" fill="#a9b2bf" />
      <path d="M24 28h48v40H24zM80 28h52v40H80zM140 28h26q8 0 14 8l21 32h-61z" fill="#45698f" />
      <path d="M30 62 56 32M88 62l26-30M148 62l26-30" stroke="#bfe0ff" strokeWidth="6" strokeLinecap="round" opacity=".7" />
      <path d="M136 22v120M76 75v67" stroke="#7d858f" strokeWidth="2" />
      <path d="M26 22h142" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <path d="M10 112h254" stroke="#4d5667" strokeWidth="8" />
      <path d="M247 88h17v16h-17z" fill="#ffe58a" stroke="#4d5667" strokeWidth="2" />
      <path d="M9 78h9v28H9z" fill="#e32222" />
    </g>
    <Wheel x={62} y={140} r={31} />
    <Wheel x={212} y={140} r={31} />
  </svg>
);
