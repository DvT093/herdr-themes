// The frame around a pane of Flying Dutchman: dark glass with round corners, and the airline's color around the pane you work in.
// A pane can't be rounded itself over a landscape, so three blocks around it (left, right, bottom) each show their part of one rounded box.
import { View, div, image } from "gpui-kit";
import { props } from "herdr";
import { maat, B, G, livery, inPaneel, thuis, aan, vooraan } from "./wereld.js";
const TOP = 43, R = 11;
export default class Kader extends View {
  // The corners of the runway go dark when the header above has left the ground.
  init(_p, cx) { cx.timer.every(250, (cx) => { const l = this.hoog(); if (l !== this.l) { this.l = l; cx.notify(); } }); }
  hoog() { const { leaf } = props(), k = G.kop?.[leaf], st = inPaneel(leaf)?.status, L = st === "working" || st === "blocked", t = k?.t0 ? (Date.now() - k.t0) / 1000 : 9; return k && t < 4.6 ? (k.op ? t > 2.6 : t < 0.8) : L; }
  // Herdr clips an image in a rounded box straight, so the runway in the corners is an image that is round itself.
  render() {
    const { kant, leaf } = props(), p = inPaneel(leaf), lucht = this.l = this.hoog();
    const doos = () => div().absolute().rounded(R).bg("#1d1b18f0").border(2).border_color(aan(leaf) ? livery(thuis(p))[0] : "#00000000").overflow_hidden();
    const r = div().id("kader-" + kant).size_full().relative().overflow_hidden().on_size_change((s) => { if (kant === "l") (G.kader ??= {})[leaf] = maat(s.height); });
    if (kant === "o") return r.child(doos().left(0).right(0).bottom(0).h(60));
    const links = kant === "l", d = doos().top(TOP).bottom(-40).w(80), kop = div().absolute().top(0).left(0).w(80).h(17).overflow_hidden();
    return r.child((links ? d.left(0) : d.right(0)).child(lucht ? kop : kop.child(image(`${B}baan-hoek-${kant}.png`).w(80).h(17))))
      // The left edge of the title's tab. A wide image in this narrow strip: Herdr fits an image in its box, and a wide one loses no height to a rounded pixel.
      .when(links && aan(leaf) && (leaf !== "main" || vooraan(p)), (e) => e.child(image(B + "tab-rand.png").absolute().left(0).top(TOP - 32).w(60).h(34)));
  }
}
