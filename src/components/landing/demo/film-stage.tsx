import {
  ArrowUpIcon, BotIcon, GlobeIcon, LockIcon, MonitorIcon, SmartphoneIcon,
} from "@/components/pixel-icons";
import { AntAvatar } from "@/components/ants/pixel-ant";
import { cn } from "@/lib/utils";
import { DOMAIN, FINDINGS, GOAL, PERSONAS, SEV_DOT, personaSeed } from "./shop-session";

/**
 * The home page demo film: ask a question, send the personas, watch one get stuck, sort what they found.
 * Every frame is a pure function of `t` (ms). There are no CSS transitions or timers, so the
 * page can play it live at the display's frame rate and scripts/render-demo-film.mjs can
 * render the same frames to video.
 */

export const F = {
  type: 700, typeEvery: 30, ask: 3500,
  send: 4100, sendOut: 9000,
  watch: 9400,
  search: 11100, product: 13100, add: 15300, zero: 17600, negative: 19500, checkout: 22200,
  find: 25000, sort: 27000, fix: 29600,
  end: 34000,
} as const;

export const CHAPTERS = [
  { at: 0, title: "Ask a question", body: "Paste your URL and say what users should be able to do." },
  { at: F.send, title: "Send the personas", body: "Each one has its own goal, habits and device." },
  { at: F.watch, title: "Watch where they get stuck", body: "Real clicks in a real browser, with their reasoning." },
  { at: F.find, title: "Fix what matters first", body: "Findings sorted low, medium and high, each with a fix." },
];
export const chapterAt = (t: number) => CHAPTERS.reduce((acc, c, i) => (c.at <= t ? i : acc), 0);

/* ------------------------------------------------------------- Easing */
const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** Eased 0..1 progress from `at` over `dur`. */
const ease = (t: number, at: number, dur = 500) => 1 - (1 - clamp((t - at) / dur)) ** 3;
const inOut = (t: number, at: number, dur: number) => {
  const x = clamp((t - at) / dur);
  return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
};
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const rise = (t: number, at: number, y = 14, dur = 550): React.CSSProperties => {
  const p = ease(t, at, dur);
  return { opacity: p, transform: `translateY(${(1 - p) * y}px)` };
};
/** A scene fades in at `from` and out just before `to`. */
const scene = (t: number, from: number, to: number): React.CSSProperties => {
  const a = from === 0 ? ease(t, 0, 400) : ease(t, from, 500);
  const b = ease(t, to - 400, 400);
  return { opacity: a * (1 - b), transform: `scale(${mix(0.985, 1, a) + b * 0.012})` };
};
const press = (t: number, at: number) => 1 - 0.05 * clamp(1 - Math.abs(t - at) / 140);

/* -------------------------------------------------------------- Cursor */
type Key = { at: number; x: number; y: number };
/** Position along keyed points; each move takes `move` ms and ends at its key's time. */
function along(keys: Key[], t: number, move = 850) {
  let { x, y } = keys[0];
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const dur = Math.min(move, k.at - keys[i - 1].at);
    const p = inOut(t, k.at - dur, dur);
    x = mix(x, k.x, p);
    y = mix(y, k.y, p);
  }
  return { x, y };
}

function Pointer({ x, y, label, clicks, t }: { x: number; y: number; label?: string; clicks: readonly number[]; t: number }) {
  const click = clicks.find((c) => t >= c - 140 && t < c + 500);
  const ring = click === undefined ? 0 : clamp((t - click) / 500);
  return (
    <div className="pointer-events-none absolute top-0 left-0 z-30" style={{ transform: `translate(${x}px, ${y}px)` }}>
      {ring > 0 && ring < 1 && (
        <span className="absolute rounded-full border-2 border-[#543fed]" style={{ inset: -6 - ring * 22, width: 12 + ring * 44, height: 12 + ring * 44, opacity: 1 - ring }} />
      )}
      <svg width="22" height="26" viewBox="0 0 22 26" style={{ transform: `scale(${click === undefined ? 1 : press(t, click)})` }} className="drop-shadow-[0_2px_3px_rgba(0,0,0,0.3)]">
        <path d="M2 1.5 L2 20.5 L7 16 L10.5 24 L14 22.5 L10.6 14.8 L17.5 14.5 Z" fill={label ? "#543fed" : "#111114"} stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      {label && <span className="absolute top-5 left-4 rounded-full bg-[#543fed] px-2.5 py-1 text-[13px] leading-none font-medium whitespace-nowrap text-white">{label}</span>}
    </div>
  );
}

/* --------------------------------------------------------------- Scenes */
type SceneProps = { t: number; narrow: boolean; W: number; H: number };

function Ask({ t, narrow, W, H }: SceneProps) {
  const text = GOAL.slice(0, Math.max(0, Math.floor((t - F.type) / F.typeEvery)));
  const typing = text.length < GOAL.length;
  const w = narrow ? 560 : 760;
  const left = (W - w) / 2;
  const top = H / 2 - 120;
  const cur = along([{ at: 0, x: W * 0.72, y: H * 0.86 }, { at: 1900, x: W * 0.7, y: H * 0.8 }, { at: F.ask - 120, x: left + w - 42, y: top + 218 }], t, 900);
  return (
    <div className="absolute inset-0" style={scene(t, 0, F.send + 300)}>
      <div className="absolute" style={{ left, top: top - 78, width: w }}>
        <p className="text-center text-[34px] tracking-[-0.03em]">What do you want to find out?</p>
      </div>
      <div className="absolute rounded-[22px] border border-black/10 bg-white p-5 shadow-[0_24px_60px_-24px_rgba(10,0,80,0.3)]" style={{ left, top, width: w, height: 250 }}>
        <span className="inline-flex items-center gap-2 rounded-full bg-[#e9efff] px-3 py-1.5 text-[15px]"><GlobeIcon className="size-[18px] text-[#543fed]" />{DOMAIN}</span>
        <p className="mt-5 text-[25px] leading-[1.35] tracking-[-0.02em]">
          {text || <span className="text-[#9997ad]">Can a new visitor…</span>}
          {(typing || t % 1000 < 500) && <span className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.18em] bg-[#543fed]" />}
        </p>
        <span className="absolute bottom-6 left-6 text-[15px] text-[#5b5a70]">4 personas · desktop and mobile</span>
        <span className="absolute right-5 bottom-5 flex size-11 items-center justify-center rounded-full bg-[#543fed] text-white" style={{ opacity: typing ? 0.35 : 1, transform: `scale(${press(t, F.ask)})` }}>
          <ArrowUpIcon className="size-6" />
        </span>
      </div>
      <Pointer {...cur} clicks={[F.ask]} t={t} />
    </div>
  );
}

const ACTIVITY = [
  ["Starting browser", `Opening ${DOMAIN}`, "Searching for “usb-c charger”"],
  ["Starting browser", `Opening ${DOMAIN}`, "Browsing Electronics"],
  ["Starting browser", "Reading page structure", "Comparing three chargers"],
  ["Starting browser", `Opening ${DOMAIN}`, "Searching on a phone"],
];

function Send({ t, narrow, W, H }: SceneProps) {
  const cardW = narrow ? 290 : 274;
  const cardH = 300;
  const cols = narrow ? 2 : 4;
  const gap = 18;
  const left = (W - cols * cardW - (cols - 1) * gap) / 2;
  const top = narrow ? 150 : 250;
  return (
    <div className="absolute inset-0" style={scene(t, F.send, F.watch + 200)}>
      <div className="absolute inset-x-0 text-center" style={{ top: narrow ? 54 : 110, ...rise(t, F.send + 150) }}>
        <p className="text-[34px] tracking-[-0.03em]">Four personas. One task.</p>
        <p className="mt-2 text-[18px] text-[#5b5a70]">{GOAL}</p>
      </div>
      {PERSONAS.map((p, i) => {
        const at = F.send + 450 + i * 180;
        const local = t - at - 900;
        const step = local < 0 ? -1 : Math.min(2, Math.floor(local / 1050));
        const Device = p.ai ? BotIcon : p.device === "mobile" ? SmartphoneIcon : MonitorIcon;
        const focus = i === 0 ? ease(t, F.sendOut - 500, 500) : 0;
        const dim = i === 0 ? 1 : 1 - 0.55 * ease(t, F.sendOut - 500, 500);
        const r = rise(t, at, 40, 750);
        return (
          <div
            key={p.name}
            className="absolute flex flex-col rounded-[20px] border bg-white p-5"
            style={{
              width: cardW, height: cardH, left: left + (i % cols) * (cardW + gap), top: top + Math.floor(i / cols) * (cardH + gap),
              ...r, opacity: Number(r.opacity) * dim, borderColor: focus ? `rgba(84,63,237,${0.1 + focus * 0.9})` : "rgba(0,0,0,0.1)",
            }}
          >
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-[#e9efff]"><AntAvatar seed={p.name + p.role} size={28} state="done" /></span>
              <p className="text-[19px] font-medium">{p.name}</p>
              <Device className="ml-auto size-[18px] text-[#5b5a70]" />
            </div>
            <p className="mt-4 text-[16px] font-medium">{p.role}</p>
            <p className="mt-1.5 text-[15px] leading-snug text-[#5b5a70]">{p.goal}</p>
            <div className="mt-auto">
              <p className="truncate text-[14px] text-[#2b2a45]">{step < 0 ? "Waiting" : ACTIVITY[i][step]}</p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#e3e6fb]">
                <div className="h-full rounded-full bg-[#543fed]" style={{ width: `${Math.round(inOut(t, at + 700, 4200) * 38)}%` }} />
              </div>
            </div>
          </div>
        );
      })}
      {narrow ? null : <p className="absolute inset-x-0 text-center text-[16px] text-[#5b5a70]" style={{ top: H - 130, ...rise(t, F.send + 1900) }}>Phanera suggests personas from your pages. Edit them or write your own.</p>}
    </div>
  );
}

/** What Dana sees. Cursor targets are in the 1366×860 screenshots' own pixels. */
const SHOTS = [
  { at: F.watch, src: "home", path: "" },
  { at: F.search, src: "search", path: "/s?k=usb-c+charger" },
  { at: F.product, src: "product-scrolled", path: "/dp/VT65W3" },
  { at: F.add, src: "cart", path: "/cart" },
  { at: F.zero, src: "cart-zero", path: "/cart" },
  { at: F.negative, src: "cart-negative", path: "/cart" },
  { at: F.checkout, src: "checkout", path: "/checkout" },
];
const DANA: Key[] = [
  { at: 0, x: 900, y: 620 },
  { at: F.search - 120, x: 622, y: 31 },
  { at: F.product - 120, x: 393, y: 335 },
  { at: F.add - 120, x: 575, y: 352 },
  { at: F.zero - 120, x: 288, y: 553 },
  { at: F.negative + 400, x: 288, y: 553 },
  { at: F.checkout - 120, x: 1195, y: 266 },
  { at: F.checkout + 1500, x: 1060, y: 470 },
];
const DANA_CLICKS = [F.search, F.product, F.add, F.zero, F.negative, F.checkout];

const THOUGHTS: { at: number; time: string; text: string; bad?: boolean }[] = [
  { at: F.watch + 500, time: "0:09", text: "Searching is faster than the menus." },
  { at: F.search + 500, time: "0:21", text: "Best seller, good reviews. That one." },
  { at: F.product + 500, time: "0:44", text: "A spare cable would be handy. Adding both." },
  { at: F.add + 600, time: "0:58", text: "It already comes with a cable. Taking the 2-pack out." },
  { at: F.zero + 500, time: "1:06", text: "It's still listed, at zero. Trying again.", bad: true },
  { at: F.negative + 600, time: "1:19", text: "Minus one? And my total dropped to $18.", bad: true },
  { at: F.checkout + 600, time: "1:37", text: "I wouldn't place this order.", bad: true },
];

function Watch({ t, narrow, W, H }: SceneProps) {
  const bw = narrow ? W - 40 : 850;
  const k = bw / 1366;
  const bh = 860 * k;
  const left = narrow ? 20 : 28;
  const top = narrow ? 24 : (H - bh - 44) / 2;
  const shot = SHOTS.reduce((acc, s, i) => (s.at <= t ? i : acc), 0);
  const cur = along(DANA, t, 950);
  // Push in on the quantity stepper while it misbehaves, then pull back for the checkout.
  const zoom = mix(1, narrow ? 1.5 : 1.42, inOut(t, F.add + 700, 1100) - inOut(t, F.checkout - 1500, 1100));
  const ox = 288 * k, oy = 600 * k;
  const visible = THOUGHTS.filter((x) => x.at <= t);
  const shown = narrow ? visible.slice(-3) : visible;
  return (
    <div className="absolute inset-0" style={scene(t, F.watch, F.find + 200)}>
      <div className="absolute overflow-hidden rounded-[16px] border border-black/10 bg-white shadow-[0_24px_60px_-28px_rgba(10,0,80,0.35)]" style={{ left, top, width: bw, height: bh + 44 }}>
        <div className="flex h-11 items-center gap-2 border-b border-black/10 bg-[#f6f7fc] px-4">
          {[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-black/15" />)}
          <span className="mx-auto flex w-[56%] items-center gap-1.5 truncate rounded-full bg-white px-3 py-1 text-[13px] text-[#5b5a70] ring-1 ring-black/5"><LockIcon className="size-3" />{DOMAIN}{SHOTS[shot].path}</span>
          <span className="w-8" />
        </div>
        <div className="relative overflow-hidden" style={{ height: bh }}>
          <div className="absolute inset-0" style={{ transform: `scale(${zoom})`, transformOrigin: `${ox}px ${oy}px` }}>
            {SHOTS.map((s, i) => (
              // All mounted from the start, so a page change never flashes while an image loads.
              // eslint-disable-next-line @next/next/no-img-element
              <img key={s.src} src={`/demo/shop/${s.src}.jpg`} alt="" className="absolute inset-0 size-full" style={{ opacity: i > shot ? 0 : i === shot ? ease(t, s.at, 180) : i === shot - 1 ? 1 : 0, zIndex: i }} />
            ))}
            {t >= F.negative && t < F.checkout && (
              <span className="absolute z-20 rounded-full border-[3px] border-[#dc2626]" style={{ left: 258 * k, top: 530 * k, width: 120 * k, height: 44 * k, opacity: ease(t, F.negative + 200, 300), transform: `scale(${mix(1.25, 1, ease(t, F.negative + 200, 400))})` }} />
            )}
            {t >= F.checkout && (
              <span className="absolute z-20 rounded-[8px] border-[3px] border-[#dc2626]" style={{ left: 938 * k, top: 364 * k, width: 292 * k, height: 48 * k, opacity: ease(t, F.checkout + 500, 300) }} />
            )}
            <div className="absolute inset-0 z-30"><Pointer x={cur.x * k} y={cur.y * k} label="Dana" clicks={DANA_CLICKS} t={t} /></div>
          </div>
        </div>
      </div>

      <div className="absolute" style={narrow ? { left: 20, right: 20, top: bh + 92 } : { left: left + bw + 30, right: 30, top }}>
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-full bg-[#e9efff]"><AntAvatar seed={personaSeed("Dana")} size={26} state="done" /></span>
          <div>
            <p className="text-[18px] leading-tight font-medium">Dana</p>
            <p className="text-[14px] text-[#5b5a70]">Thinking out loud</p>
          </div>
        </div>
        <ol className={cn("grid", narrow ? "mt-5 gap-3" : "mt-5 gap-2")}>
          {shown.map((x) => (
            <li key={x.at} className={cn("flex gap-3 rounded-[12px] px-3.5 py-2.5 text-[16px] leading-snug", x.bad ? "bg-[#fdf0ef] text-[#7f1d1d]" : "bg-[#f1f4ff]")} style={rise(t, x.at, 10, 400)}>
              <span className="w-8 shrink-0 text-[13px] leading-[1.6] tabular-nums opacity-60">{x.time}</span>{x.text}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** Findings land in a pile, then sort themselves into a low / medium / high board. */
const COLUMNS = ["Low", "Medium", "High"] as const;
const COLUMN_TINT = { Low: "#eef0f6", Medium: "#fff4e0", High: "#ffebee" } as const;

function Find({ t, narrow, W, H }: SceneProps) {
  const pad = narrow ? 20 : 40;
  const gap = narrow ? 12 : 18;
  const colW = (W - pad * 2 - gap * 2) / 3;
  const top = narrow ? 150 : 158;
  const colH = H - top - (narrow ? 24 : 36);
  const cardW = colW - (narrow ? 16 : 28);
  const cardH = narrow ? 168 : 132;
  const board = ease(t, F.sort - 300, 600);
  const open = inOut(t, F.fix, 700);
  const counts = COLUMNS.map((c) => FINDINGS.filter((f) => f.sev === c).length);
  return (
    <div className="absolute inset-0" style={scene(t, F.find, F.end)}>
      <div className="absolute" style={{ left: pad, right: pad, top: narrow ? 28 : 40, ...rise(t, F.find + 150) }}>
        <p className={cn("tracking-[-0.03em]", narrow ? "text-[30px]" : "text-[36px]")}>2 of 4 personas completed the task</p>
        <p className="mt-1.5 text-[17px] text-[#5b5a70]">Dana and Marco reached checkout with the wrong total.</p>
      </div>
      {COLUMNS.map((c, i) => (
        <div key={c} className="absolute rounded-[22px]" style={{ left: pad + i * (colW + gap), top, width: colW, height: colH, background: COLUMN_TINT[c], opacity: board, transform: `translateY(${(1 - board) * 24}px)` }}>
          <div className={cn("flex items-center gap-2.5 px-5 pt-4 font-medium", narrow ? "text-[16px]" : "text-[18px]")}>
            <span className={cn("size-2.5 rounded-full", SEV_DOT[c])} />{c}
            <span className="ml-auto text-[15px] font-normal text-[#5b5a70]">{FINDINGS.filter((f, k) => f.sev === c && t >= F.sort + k * 260 + 450).length || (t > F.fix ? counts[i] : 0)}</span>
          </div>
        </div>
      ))}
      {FINDINGS.map((f, i) => {
        const col = COLUMNS.indexOf(f.sev);
        const row = FINDINGS.slice(0, i).filter((x) => x.sev === f.sev).length;
        const from = { x: (W - cardW) / 2 + (i - 1.5) * 16, y: top + 130 + i * 16, r: (i - 1.5) * 4 };
        const to = { x: pad + col * (colW + gap) + (colW - cardW) / 2, y: top + 56 + row * (cardH + 12) };
        const p = inOut(t, F.sort + i * 260, 800);
        const r = rise(t, F.find + 500 + i * 170, 40);
        const high = f.sev === "High";
        const lift = Math.sin(p * Math.PI);
        return (
          <div
            key={f.t}
            className="absolute overflow-hidden rounded-[16px] border bg-white"
            style={{
              width: cardW, height: cardH + (high ? open * (narrow ? colH - cardH - 72 : 242) : 0), zIndex: high ? 5 : 4 - i,
              opacity: Number(r.opacity) * (high ? 1 : 1 - open * 0.45),
              transform: `translate(${mix(from.x, to.x, p)}px, ${mix(from.y, to.y, p) + (1 - ease(t, F.find + 500 + i * 170, 550)) * 40}px) rotate(${from.r * (1 - p)}deg) scale(${1 + lift * 0.05})`,
              borderColor: high && open ? `rgba(84,63,237,${0.1 + open * 0.9})` : "rgba(10,0,80,0.1)",
              boxShadow: `0 ${8 + lift * 24}px ${20 + lift * 40}px -14px rgba(10,0,80,${0.18 + lift * 0.2})`,
            }}
          >
            <div className={narrow ? "p-3.5" : "p-[18px]"} style={{ height: cardH }}>
              <p className={cn("leading-snug font-medium", narrow ? "text-[15px]" : "text-[17px]")}>{f.t}</p>
              <span className={cn("absolute flex gap-1", narrow ? "left-3" : "left-4")} style={{ top: cardH - (narrow ? 40 : 46) }}>
                {f.p.map((n) => <span key={n} className="flex size-8 items-center justify-center rounded-full bg-[#e9efff]"><AntAvatar seed={personaSeed(n)} size={21} state="done" /></span>)}
              </span>
            </div>
            {high && (
              <div className={cn("absolute flex flex-col", narrow ? "inset-x-3.5" : "inset-x-[18px]")} style={{ top: cardH + 2, height: colH - cardH - 92, opacity: ease(t, F.fix + 450, 500) }}>
                <div className={cn("shrink-0 rounded-[10px] border border-black/10 bg-white bg-no-repeat", narrow ? "h-[92px]" : "h-[104px]")} style={{ backgroundImage: "url(/demo/shop/cart-negative.jpg)", backgroundSize: "1366px auto", backgroundPosition: narrow ? "-252px -506px" : "-252px -500px" }} />
                <p className="mt-4 text-[14px] text-[#5b5a70]">Suggested fix</p>
                <p className={cn("mt-1 leading-snug", narrow ? "text-[15px]" : "text-[17px]")}>Remove the item when its quantity reaches zero, and reject negative quantities at checkout.</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** The film's frame at `t`, drawn at its design size. Scale it from outside. */
export const filmSize = (narrow: boolean) => (narrow ? { W: 640, H: 860 } : { W: 1280, H: 740 });

export function FilmStage({ t, narrow = false }: { t: number; narrow?: boolean }) {
  const { W, H } = filmSize(narrow);
  const props = { t, narrow, W, H };
  return (
    <div className="relative overflow-hidden bg-[#fcfcff] text-[#0a0050]" style={{ width: W, height: H }}>
      {t < F.send + 300 && <Ask {...props} />}
      {t >= F.send && t < F.watch + 200 && <Send {...props} />}
      {/* Mounted early so its screenshots are decoded before they're needed. */}
      <div style={{ visibility: t >= F.watch && t < F.find + 200 ? "visible" : "hidden" }}><Watch {...props} /></div>
      {t >= F.find && <Find {...props} />}
    </div>
  );
}
