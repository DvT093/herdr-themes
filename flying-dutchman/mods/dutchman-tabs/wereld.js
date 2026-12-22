// Shared by all mods of this theme: which country, which light, colors and images.
import { div, image } from "gpui-kit";
import { theme as base, shared, setShared, props, agents, focused, panes, spaces, layout, layoutOptions, exec, appHome, settings } from "herdr";
/** on_size_change reports window pixels; everything we draw is scaled by the zoom. */
export const zoom = () => Number(settings()?.zoom) || 1;
export const maat = (n) => n / zoom();
export const B = "mods/dutchman-scenery/beeld/", BG = "mods/dutchman-scenery/backgrounds/";
// Filled in by the build: "oil" or "air".
export const W = () => "air";
/** Kept in shared.json: <theme>.country per space, and .everywhere for when one country goes for all. */
export const KEY = W() === "air" ? "flying-dutchman." : "oil-field.";
const AIR = [["nederland", "Netherlands", "🇳🇱"], ["engeland", "United Kingdom", "🇬🇧"], ["duitsland", "Germany", "🇩🇪"], ["emiraten", "UAE", "🇦🇪"], ["qatar", "Qatar", "🇶🇦"], ["japan", "Japan", "🇯🇵"], ["singapore", "Singapore", "🇸🇬"], ["rusland", "Russia", "🇷🇺"], ["brunei", "Brunei", "🇧🇳"]];
const OIL = [["brunei", "Brunei", "🇧🇳"], ["nederland", "Netherlands", "🇳🇱"], ["texas", "Texas", "🇺🇸"], ["oman", "Oman", "🇴🇲"], ["nigeria", "Nigeria", "🇳🇬"], ["rusland", "Russia", "🇷🇺"]];
export const LANDEN = W() === "air" ? AIR : OIL;
const START = W() === "air" ? AIR.map((l) => l[0]) : ["brunei", "texas", "nederland", "oman", "nigeria", "rusland"];
/** Accent and title color per airline livery. */
const LIVERY = { nederland: ["#00A1DE", "#00508a"], engeland: ["#d3202f", "#1b2a63"], duitsland: ["#f9b000", "#05164d"], emiraten: ["#e01a22", "#0b6b3a"], qatar: ["#6e1038", "#6e1038"], japan: ["#d7001a", "#a00014"], singapore: ["#dda94a", "#14265a"], rusland: ["#d8141c", "#14235c"], brunei: ["#fbc707", "#3a393c"] };
export const livery = (space) => LIVERY[land(space ?? hier()?.id)] ?? LIVERY.nederland;
/** A country belongs to a space: picked with the flag, else in order. With the option "per_space" off, one country goes for all of them. */
export const perSpace = () => keuze("per_space") !== false;
const geldig = (l) => LANDEN.some((x) => x[0] === l);
function eigen(id) {
  const own = (shared(KEY + "country") ?? {})[id];
  return geldig(own) ? own : START[Math.max(0, spaces().findIndex((s) => s.id === id)) % START.length];
}
export function land(id) {
  if (perSpace()) return eigen(id);
  const een = shared(KEY + "everywhere");
  return geldig(een) ? een : eigen(hier()?.id);
}
export const kiesLand = (id, l) => (perSpace() ? setShared(KEY + "country", { ...(shared(KEY + "country") ?? {}), [id]: l }) : setShared(KEY + "everywhere", l));
export const hier = () => spaces().find((s) => s.active);
/** Choices from Settings > Look: per_space, time_of_day, motion and usage. */
export const keuze = (k) => layoutOptions()?.[k];
/** dag (day), avond (evening) or nacht (night): picked in the options, else by the clock. */
export function licht() {
  const v = { day: "dag", evening: "avond", night: "nacht" }[keuze("time_of_day")];
  if (v) return v;
  const u = new Date().getHours();
  return u >= 21 || u < 7 ? "nacht" : u >= 17 ? "avond" : "dag";
}
export const stil = () => keuze("motion") === "off";
export const zuinig = () => keuze("motion") === "saver";
/** Panels float on the landscape, so their ink follows the light. Flyouts keep their own surface. */
export function theme() {
  const t = base();
  if (props()?.overlay || props()?.fly || props()?.sortMenu) return t;
  const dag = licht() === "dag", inkt = dag ? (W() === "air" ? "#12303f" : "#1f2a30") : "#ffffff";
  return { ...t, chrome: "#00000000", border: "#00000000", foreground: inkt, muted: inkt + "e0", dim: inkt + "b0", hover: dag ? "#ffffff55" : "#ffffff22",
    selected: dag ? "#fffffff2" : "#ffffff3d", blocked: dag ? "#b34700" : "#ffb070", done: dag ? "#1d5f8c" : "#9fd6ff", working: inkt };
}
/** Frosted glass behind the lists, so a cloud doesn't swallow the text. */
export const VLAK = () => (props()?.overlay || props()?.fly ? "#00000000" : licht() === "dag" ? "#ffffff6b" : "#0c1830a0");
/** The picked cell in the rail: the see-through panel colour with an arrow to the list, or safety yellow. */
export const MERK = () => (W() === "air" ? (licht() === "dag" ? "#ffffff6b" : "#0c1830a0") : "#F5B921");
export const pijl = () => div().when(W() === "air", (e) => e.absolute().right(-8).top(0).bottom(0).w(8).flex().items_center().child(image(`${B}pijl-${licht() === "dag" ? "dag" : "nacht"}.png`).w(8).h(16).flex_none()));
/** Status as a picture: working, needs you, done. Nothing when there is nothing. */
export function teken(status, groot = 1, landnaam) {
  const air = W() === "air", l = landnaam ?? land(hier()?.id);
  if (status === "working") return air ? image(`${B}jet-klein-${l}.png`).w(48).h(17).flex_none() : image(`${B}mini-${l}.png`).w(36).h(28).flex_none();
  if (status === "blocked") return air ? image(B + "bel.png").size(22 * groot).flex_none() : image(B + "vlam.png").w(15 * groot).h(22 * groot).flex_none();
  if (status === "done") return air ? image(B + (l === "nederland" ? "huisje.png" : "koffer.png")).w(15 * groot).h(21 * groot).flex_none() : image(B + "druppel.png").w(15 * groot).h(19 * groot).flex_none();
  return null;
}
/** The conversation that has the keyboard, also when it is a pinned pane. */
export const nu = () => { const t = focused()?.terminal; return (t && agents().find((a) => a.terminal === t || a.address === t)) || agents().find((a) => a.focused); };
const zoek = (n, id) => (n?.id === id ? n : (n?.children ?? []).reduce((r, c) => r ?? zoek(c, id), null));
/** The window's size, put together from the blocks along its edges: sidebar, bottom strip and usage, and the strip at the far right. */
export const venster = () => ({ w: (G.begin ?? 300) + (G.onder ?? 600) + (keuze("usage") === false ? 0 : 320), h: G.vh });
/** A photo is cut off at the top and bottom on a wide screen, and the runway lies at the bottom. So wide windows get a photo with less sky. */
export function vorm() {
  const { w, h } = venster(), r = h && G.onder ? w / h : 1;
  return r < 1.65 ? "" : r < 2.1 ? "-16x9" : "-21x9";
}
/** Swaps the landscape behind the window, only on a real change. */
let bezig = false, nog = false;
export async function achtergrond() {
  // Asked again while a swap is under way: look once more when it is done.
  if (bezig) { nog = true; return; }
  const root = layout();
  if (!zoek(root, "held")) return;
  // During a take-off or landing the flight itself says when the photo changes.
  if (G.wisselOp && Date.now() < G.wisselOp) return;
  const l = licht(), s = nu()?.status;
  const wil = BG + (W() === "air" ? (s === "working" || s === "blocked" ? `lucht-${l}.jpg` : `veld-${land(voor())}-${l}${vorm()}.jpg`) : `field-${land(voor())}-${l}.jpg`);
  if (root.background?.image === wil) return;
  bezig = true;
  try { await exec("env", ["HERDR_APP_HOME=" + appHome(), "herdr-app", "do", "layout.set", JSON.stringify({ layout: { ...root, background: { image: wil, fit: "cover" } } })]); } finally { bezig = false; if (nog) { nog = false; achtergrond(); } }
}
/* ---------- flowing oil ----------
   Everything that moves runs on one clock and redraws at the same moment, so flowing oil next to a working pump costs almost no extra frames.
   A wave is 160 px long, in 40 steps. `a` is how far a piece of pipe lies from the start of the pane header, so a wave runs on from piece to piece. */
export const G = (globalThis.__oilfield ??= { fps: 12, hoog: {}, breed: {} });
export const tempo = () => ({ smooth: 20, saver: 6 })[keuze("motion")] ?? G.fps;
export const wacht = () => { const s = 1000 / tempo(), w = s - (Date.now() % s); return w < 5 ? w + s : w; };
export const fase = () => Math.floor(Date.now() / 42.5) % 40;
/** Keeps a view flowing while `werkt()` is true; otherwise it only looks, without drawing. */
export function stroomt(v, cx, werkt) {
  v.f = 0;
  const tik = (cx) => { const aan = W() === "oil" && !stil() && werkt(); if (aan) { v.f = fase(); cx.notify(); } cx.timer.after(aan ? wacht() : 400, tik); };
  cx.timer.after(400, tik);
}
const mod = (x, n) => ((x % n) + n) % n;
export const golfH = (f, a) => image(B + "stroom-h.png").absolute().top(0).left(mod(f * 4 - a, 160) - 160).w(2560).h(140);
export const golfOp = (f, a) => image(B + "stroom-v.png").absolute().left(0).bottom(mod(f * 4 - a, 160) - 160).w(140).h(2560);
export const golfNeer = (f, a) => image(B + "stroom-v.png").absolute().left(0).top(mod(f * 4 - a, 160) - 160).w(140).h(2560);
export const golfBocht = (n, f, a) => { const j = mod(Math.round(f - a / 4), 40); return div().absolute().size(22).overflow_hidden().child(image(`${B}stroom-${n}.png`).absolute().left(-24 * (j % 8) - 1).top(-24 * Math.floor(j / 8) - 1).w(192).h(120)); };
/** The conversation in a pane: "main" is the open tab, "pin-<terminal>" a tab beside it. */
export function inPaneel(leaf) {
  if (leaf?.startsWith("pin-")) return panes().find((p) => p.terminal === leaf.slice(4));
  const tab = spaces().find((s) => s.active)?.tabs?.find((t) => t.active)?.id, p = panes().filter((x) => x.tab === tab);
  return p.find((x) => x.focused) ?? p.find((x) => x.status === "working") ?? p[0];
}
/** Whether a pane starts at the left edge of its frame. With a split in one tab only the first one does. */
export function vooraan(p) { return Boolean(p) && (p.zoomed || (panes().find((x) => x.tab === p.tab)?.pane ?? p.pane) === p.pane); }
/** The space a pane lives in, and whether a pane has the keyboard. */
export const thuis = (p) => spaces().find((s) => (s.tabs ?? []).some((x) => x.id === p?.tab))?.id ?? hier()?.id;
/** The space of the conversation you work in. With panes side by side that can be another one than the space open in the sidebar; landscape, flag and aircraft follow it. */
export function voor() {
  // A menu or the palette takes the keyboard for a moment: then the last pane counts, as long as it is on screen.
  const t = focused()?.terminal ?? (zoek(layout(), "pin-" + G.laatst) ? G.laatst : null), p = t && panes().find((x) => x.terminal === t);
  if (!p) return hier()?.id;
  G.laatst = t;
  return thuis(p);
}
export function aan(leaf) {
  const t = focused()?.terminal;
  if (leaf?.startsWith("pin-")) return t === leaf.slice(4);
  const tab = spaces().find((s) => s.active)?.tabs?.find((x) => x.active)?.id;
  return panes().some((p) => p.tab === tab && p.terminal === t);
}
/** The bottom-left pane: where the pipe from the pump comes in. */
export function linksonder() {
  const zoek = (n, i) => (n?.id === i ? n : (n?.children ?? []).reduce((r, c) => r ?? zoek(c, i), null));
  const loop = (n) => { if (n.id === "main" || n.id?.startsWith("pin-")) return n.hidden ? null : n.id; const k = n.type === "row" ? n.children ?? [] : [...(n.children ?? [])].reverse(); for (const c of k) { const r = loop(c); if (r) return r; } return null; };
  const a = zoek(layout(), "split-area");
  return (a && loop(a)) ?? "main";
}
