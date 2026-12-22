// Take-off and landing. Herdr can't rotate an image, so every nose angle is drawn beforehand: one sheet per country, 10 angles x 3 gear positions.
// The photo behind the window can't move either. During the run a rushing strip covers its runway, and the photo is swapped when the ground is out of sight.
import { div, image } from "gpui-kit";
import { window as win } from "herdr";
import { zoom, B, BG, G, venster, vorm, licht, stil, wacht, zuinig, land, voor } from "./wereld.js";
export const DUUR = 4600;
const HOEK = [4, 2, 0, -1.5, -3, -5, -7, -9, -11, -13];
const glad = (x) => x * x * (3 - 2 * x);
/** Value at time t between keyframes [time, value], eased. */
export function kf(t, k) {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t < k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * glad((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
  return k[k.length - 1][1];
}
/** Everything that moves at t seconds: nose angle, height (0 ground, 1 air), shift, gear, distance covered, runway in view, runway sunk away. */
export function stand(op, t) {
  if (op) return { hoek: kf(t, [[1.8, 0], [2.6, -13], [3.4, -11], [4.6, 0]]), y: kf(t, [[2, 0], [4.6, 1]]), x: kf(t, [[0, 0], [1.4, 0], [2.8, 1], [4.6, 0]]), wiel: t < 2.8 ? 0 : t < 3.1 ? 1 : 2,
    weg: 420 * Math.min(t, 3.2) ** 2, v: 840 * Math.min(t, 3.2), baan: kf(t, [[0.1, 0], [0.7, 1]]), zak: kf(t, [[2.4, 0], [3.1, 1]]), rook: -1 };
  const r = Math.max(0, Math.min(t - 2.3, 2.1));
  return { hoek: kf(t, [[0, 0], [0.9, 3], [2.2, -6], [2.5, -5], [3.1, 0]]), y: kf(t, [[0, 1], [2.3, 0]]), x: 0, wiel: t < 0.4 ? 2 : t < 0.7 ? 1 : 0,
    weg: 1700 * Math.min(t, 2.3) + 1700 * (r - r * r / 4.2), v: 1700 * (1 - r / 2.1), baan: kf(t, [[3.7, 1], [4.5, 0]]), zak: kf(t, [[0.45, 1], [1, 0]]), rook: t - 2.25 };
}
/** Loads everything a flight needs ahead of time, so no frame is ever empty and the photo never flashes dark. */
export const klaar = (land) => div().absolute().left(0).bottom(0).size(1).overflow_hidden().opacity(0.01).child(image(`${B}vliegtuig-standen-${land}.png`).absolute().left(0).top(0).w(1500).h(750)).child(image(B + "strepen.png").absolute().left(0).top(0).w(2496).h(58))
  .children([`vliegtuig-lucht-${land}`, `vliegtuig-grond-${land}`, "schaduw", "rook", "wolkje", ...(GESCHILDERD.includes(land) ? ["ver", "mid", "dichtbij"].flatMap((n) => [`baan-${n}-${licht()}`, `baan-${n}-${licht()}-snel`]) : []), `snel-${licht()}`, "snel-kop", `dek-${licht()}`, `losse-${licht()}`].map((n) => image(`${B}${n}.png`).absolute().left(0).top(0).w(240).h(96)))
  .children([`lucht-${licht()}`, `veld-${land}-${licht()}${vorm()}`].map((n) => image(`${BG}${n}.jpg`).absolute().left(0).top(0).w(1392).h(900)));
/** When the photo may be swapped, in seconds. */
export const WISSEL = { op: 2.4, neer: 0.75 };
const hoekNr = (h) => HOEK.reduce((b, x, n) => (Math.abs(x - h) < Math.abs(HOEK[b] - h) ? n : b), 0);
// The white strobes of a real airliner, on the wingtip and the tail: one short flash, from engine start to parking. In between there is nothing to see.
const LAMP = [[59, 44.6, 26], [11, 43.4, 22]];
/** The strobes when they flash right now, for an aircraft of width w with its nose at an angle. */
export function lampen(w, hoek = 0) {
  const p = Date.now() % 1300;
  if (stil() || p > 100) return [];
  const q = w / 240, a = (HOEK[hoekNr(hoek)] * Math.PI) / 180, ox = 117.7, oy = 75.2;
  return LAMP.map(([x, y, m]) => { const dx = 6 + x * 0.95 - ox, dy = 10 + y * 0.95 - oy; return image(B + "lamp-wit.png").absolute().left((ox + dx * Math.cos(a) - dy * Math.sin(a) - m / 2) * q).top((oy + dx * Math.sin(a) + dy * Math.cos(a) - m / 2) * q).size(m * q); });
}
/** The aircraft at one angle; w is the width the still image would have. */
export function toestel(land, s, w) {
  const q = w / 240, i = hoekNr(s.hoek) + s.wiel * 10, cw = 250 * q, ch = 150 * q;
  return div().absolute().left(-5 * q).top(-30 * q).w(cw).h(ch).overflow_hidden().child(image(`${B}vliegtuig-standen-${land}.png`).absolute().left(-(i % 6) * cw).top(-Math.floor(i / 6) * ch).w(6 * cw).h(5 * ch));
}
const PER = 104;
/** The rushing runway: the photo's own colors smeared out, with stripes flying by. x0 = where this piece starts. */
/** Countries whose airport is painted (style B): their runway rushes by as three seamless strips, far slow and near fast. */
const GESCHILDERD = ["brunei", "nederland", "engeland", "duitsland", "emiraten", "qatar", "japan", "rusland", "singapore"], STROOK = [["ver", 34, 0.72], ["mid", 32, 1], ["dichtbij", 28, 1.4]];
function stroken(s, h, x0) {
  const tw = h * (2400 / 94), t = licht(), snel = Math.max(0, Math.min(1, ((s.v ?? 0) - 600) / 1400));
  let y = 0;
  return div().absolute().left(0).right(0).bottom(-s.zak * h * 1.1).h(h).overflow_hidden().opacity(s.baan).children(STROOK.map(([n, d, sp]) => {
    const hh = (h * d) / 94, top = y, o = (s.weg * sp * (h / 58) + x0) % tw;
    y += hh;
    const rij = (x) => Array.from({ length: 3 }, (_, i) => image(`${B}baan-${n}-${t}${x}.png`).absolute().left(i * tw - o).top(0).w(tw + 1).h(hh + 0.5));
    return div().absolute().left(0).right(0).top(top).h(hh + 0.5).overflow_hidden().children(rij("")).when(snel > 0.02, (e) => e.child(div().absolute().inset_0().opacity(snel).children(rij("-snel"))));
  }));
}
export function baan(s, h, x0 = 0, kop = false) {
  if (!kop && GESCHILDERD.includes(land(voor()))) return stroken(s, h, x0);
  const p = PER * (h / 58), l = kop ? "kop" : licht();
  return div().absolute().left(0).right(0).bottom(-s.zak * h * 1.1).h(h).overflow_hidden().opacity(s.baan)
    .children(Array.from({ length: 5 }, (_, i) => { const w = h * (2400 / 116); return image(`${B}snel-${l}.png`).absolute().left(i * w - (x0 % w)).top(0).w(w + 1).h(h); }))
    .child(image(B + "strepen.png").absolute().left(-((s.weg * (h / 58) + x0) % p)).top(0).w(p * 24).h(h).opacity({ dag: 0.9, kop: 0.9, avond: 0.6, nacht: 0.3 }[l]));
}
/** A cloud that comes past: from right to left, down while climbing and up while descending. */
export function wolk(op, t, van, tot, breed, groot, hoog) {
  const p = (t - van) / (tot - van);
  if (p <= 0 || p >= 1) return null;
  return image(B + "wolkje.png").absolute().left(breed - p * (breed + groot)).top(op ? hoog - 60 + p * 130 : hoog + 60 - p * 130).w(groot).h(groot * 0.42).opacity({ dag: 0.95, avond: 0.6, nacht: 0.22 }[licht()]);
}
export const bezig30 = () => { const s = zuinig() ? 66.6 : 33.3, w = s - (Date.now() % s); return w < 5 ? w + s : w; };
/** Height of the runway in the photo, which covers the window like a background-size: cover. */
export function baanhoogte() { const { w, h } = venster(); return h ? 58 * Math.max(h / { "": 900, "-16x9": 783, "-21x9": 597 }[vorm()], w / 1392) : 54; }
/** The cloud deck under the aircraft, and loose clouds behind it: two strips that drift at their own speed. x0 = where this piece starts, so the deck runs on under the panes. */
const trek = (naam, snel, h, x0) => { const p = h * 10, q = zoom() * 2, o = Math.round((((stil() ? 0 : Date.now() / 1000) * snel + x0) % p) * q) / q; return Array.from({ length: 3 }, (_, i) => image(`${B}${naam}-${licht()}.png`).absolute().left(i * p - o).top(0).w(p + 1).h(h + 0.1)); };
export const dek = (zak = 0, x0 = 0) => div().absolute().left(0).right(0).bottom(-36 - zak * 90).h(120).overflow_hidden().children(trek("dek", 46, 120, x0));
export const losse = (zak = 0) => div().absolute().left(0).right(0).top(4 + zak * 70).h(64).overflow_hidden().opacity(0.9 * (1 - zak)).children(trek("losse", 17, 64, 0));
/** How far the clouds are out of sight at t seconds of a take-off or landing. */
export const dekWeg = (op, t) => (op ? kf(t, [[2.4, 1], [3.9, 0]]) : kf(t, [[0, 0], [0.8, 1]]));
/** For the strip along the bottom of the window: keeps a view moving while something moves there. */
export function grond(v, cx) {
  const tik = (cx) => { const b = G.vlucht || (G.boven && !stil() && win()?.visible !== false); if (b || v.was || G.boven !== v.boven) cx.notify(); v.was = Boolean(b); v.boven = G.boven; cx.timer.after(G.vlucht ? bezig30() : b ? wacht() : 150, tik); };
  cx.timer.after(400, tik);
}
/** What is to be seen there now. x0 = where this piece starts in the window. */
export function onder(r, x0) {
  const v = G.vlucht;
  if (!v) return G.boven ? r.child(div().absolute().left(0).right(0).bottom(0).h(34).child(dek(0, x0))) : r;
  const t = (Date.now() - v.t0) / 1000, dw = dekWeg(v.op, t);
  return r.child(div().absolute().left(0).right(0).bottom(0).h(34).child(baan(stand(v.op, t), baanhoogte(), x0)).when(dw < 1, (e) => e.child(dek(dw, x0))));
}

/** Ground shadow under an aircraft of width w, in the coordinates of its box (top-left; on the ground the image's top is 58 down). Herdr can't blur, so it is a soft ellipse image: a tight contact shadow under the wheels and a softer one under the hull. It stays on the ground when the aircraft lifts: shorter with the nose up, moving away from the sun (right), lighter and wider. */
export function schaduw(w, s = { hoek: 0, y: 0 }, naam = "schaduw", boven = 58, stijg = 58) {
  const k = w / 240, G = boven + 82 * k, hoog = s.y * stijg + Math.max(0, -s.hoek) * k * 2.5, c = Math.cos((s.hoek * Math.PI) / 180), sw = 214 * k * c * (1 + s.y * 0.15), sh = 20 * k * (1 + s.y * 0.6), vast = Math.max(0, 1 - hoog / (6 * k));
  const romp = Math.max(0, 0.95 * (1 - s.y * 1.3));
  return [romp > 0.01 ? image(`${B}${naam}.png`).absolute().left(10 * k + (214 * k - sw) / 2 + hoog * 0.9).top(G - sh * 0.42).w(sw).h(sh).opacity(romp) : null,
    vast > 0.01 ? image(`${B}${naam}.png`).absolute().left(98 * k).top(G - 3.2 * k).w(122 * k * c).h(6.4 * k).opacity(vast) : null].filter(Boolean);
}
/** Tyre smoke at touchdown (s.rook seconds after the wheels hit): puffs that start at the rear main wheels and stay behind them (left, the aircraft rolls right), swell, rise a little and fade. Box coordinates as schaduw(). */
export function bandenrook(w, s) {
  const r = s.rook ?? -1;
  if (stil() || r <= 0 || r >= 1.8) return [];
  const k = w / 240, G = 58 + 82 * k;
  return [0, 0.04, 0.09, 0.15, 0.24, 0.36].map((t0, i) => {
    const a = r - t0;
    if (a <= 0 || a > 1.4) return null;
    const bw = (22 + a * 150) * k * (1 + i * 0.08) * (1 + a * 0.6), bh = bw * 0.5 / (1 + a * 0.6);
    return image(`${B}rook.png`).absolute().left(108 * k - bw * 0.85 - a * 140 * k).top(G - bh * 0.78 - a * 10 * k).w(bw).h(bh).opacity(0.85 * Math.pow(1 - a / 1.4, 1.6));
  }).filter(Boolean);
}
