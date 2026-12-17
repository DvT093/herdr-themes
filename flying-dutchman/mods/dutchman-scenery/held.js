// Bottom of the sidebar: the pumpjack or platform of this conversation, or its aircraft.
// Motion = one sheet with every position, and a clock that shows one at a time. Never an animated webp or .loop(): then Herdr redraws the whole window at full speed (measured: 38% CPU against 12%).
import { View, div, image } from "gpui-kit";
import { props, window, run, openOverlay, setShared, shared, exec, settings } from "herdr";
import { h_flex, v_flex } from "gpui-base";
import { maat, B, KEY, kiesLand, perSpace, W, LANDEN, land, hier, voor, licht, nu, stil, theme, achtergrond, vorm, G, linksonder, wacht, fase, golfH, golfNeer, golfOp, golfBocht } from "./wereld.js";
import { VEL } from "./vel.js";
// Frames per second when Motion is Auto: smooth on power, frugal on battery.
const STROOM = 20, ACCU = 12;
/** One position from a sheet, at scale k. */
function stand(naam, i, k) {
  const [, , w, h, n, kol] = VEL[naam], r = Math.floor(i / kol);
  return div().overflow_hidden().w(w * k).h(h * k).child(image(`${B}vel-${naam}${naam === "vlam" || licht() === "dag" ? "" : "-" + licht()}.webp`).absolute().left(-(i % kol) * w * k).top(-r * h * k).w(kol * w * k).h(Math.ceil(n / kol) * h * k));
}
const VH = 60;
import { leesContext } from "./context.js";
import { DUUR, WISSEL, stand as houding, toestel, baan, wolk, bezig30, baanhoogte, dek, losse, dekWeg, klaar, lampen } from "./vlucht.js";
export default class Held extends View {
  init(_p, cx) {
    if (props()?.kies) return;
    this.breed = 300;
    // Follows the space, the status and the light. Only looks, draws nothing.
    const loop = () => { if (!perSpace() && !shared(KEY + "everywhere") && hier()) kiesLand(null, land(hier().id)); achtergrond(); };
    cx.timer.after(400, loop);
    cx.timer.every(1500, loop);
    this.i = 0; this.v = 0;
    const voeding = async () => { try { G.fps = (await exec("pmset", ["-g", "batt"])).stdout.includes("AC Power") ? STROOM : ACCU; } catch { G.fps = ACCU; } };
    voeding(); cx.timer.every(20000, voeding);
    leesContext(); cx.timer.every(8000, () => leesContext());
    const tik = (cx) => {
      const st = W() === "air" || stil() ? null : nu()?.status;
      // Stops only when the stroke is finished, so the pump never jumps.
      const pomp = st === "working" || (st && this.i), vlam = !pomp && st === "blocked";
      if (pomp) this.i = (this.i + 1) % 60; else if (vlam) this.v = (this.v + 1) % 12;
      if (st === "working") this.f = fase();
      if (pomp || vlam) cx.notify();
      cx.timer.after(pomp ? wacht() : vlam ? 1000 / ACCU : 400, tik);
    };
    cx.timer.after(400, tik);
    if (W() === "air") {
      // Take-off and landing: 30 frames per second, but only while it lasts. In between the aircraft bobs a little, in step with the radar.
      const vlieg = (cx) => {
        const t = this.t0 ? Date.now() - this.t0 : null, st = nu()?.status, L = st === "working" || st === "blocked";
        G.boven = L && !this.t0;
        if (t !== null && t >= DUUR) { this.t0 = 0; G.vlucht = null; cx.notify(); }
        else if (t !== null) { if (!this.gewisseld && Date.now() >= G.wisselOp) { this.gewisseld = true; achtergrond(); } cx.notify(); }
        else if (L !== this.lucht || (L && !stil() && window()?.visible !== false)) cx.notify();
        cx.timer.after(this.t0 ? bezig30() : L && !stil() ? wacht() : 150, vlieg);
      };
      cx.timer.after(400, vlieg);
    }
  }
  /** The landscape changes in the same moment as the aircraft or pump, not at the next look. */
  decor() {
    const wil = [land(voor()), nu()?.status, licht(), vorm()].join();
    if (wil !== this.wil) { this.wil = wil; achtergrond(); }
  }
  kiezer() {
    const air = W() === "air", t = theme(), space = props().kies, nuLand = land(space);
    return v_flex().size_full().p(5).rounded(9).bg(t.popover).text_size(13)
      .child(div().px(8).pt(5).pb(6).text_size(11.5).font_semibold().text_color(t.muted).child(air ? "Airline" : "Oil field"))
      .children(LANDEN.map(([id, naam, vlag]) => h_flex().id("land-" + id).h(32).px(8).gap(11).rounded(7).items_center().cursor_pointer().hover((e) => e.bg(t.hover))
        .on_click(() => { kiesLand(space, id); run("overlay.close", { id: props().overlay }); })
        .child(div().text_size(18).child(vlag)).child(div().flex_1().font_medium().text_color(t.foreground).child(naam))
        .when(id === nuLand, (e) => e.child(div().text_color(t.foreground).child("✓")))));
  }
  render() {
    if (props()?.kies) return this.kiezer();
    const air = W() === "air", a = nu(), st = a?.status, smal = this.breed < 150, t = theme();
    const vak = div().id("held").size_full().relative().overflow_hidden().on_size_change((s, cx) => { const b = Math.round(maat(s.width)); if (b !== this.breed) { this.breed = b; cx.notify(); } });
    const vlag = LANDEN.find((x) => x[0] === land(voor()));
    // The flag picks the country. A click doesn't know where it was, the mouse button does. Place is in window pixels; the menu's size scales with the zoom.
    const knop = h_flex().id("land").absolute().left(smal ? (air ? 22 : 30) : 3).bottom(smal && air ? 112 : 4).h(28).px(smal ? 6 : 4).gap(7).rounded(8).items_center().cursor_pointer().hover((e) => e.bg("#ffffffe0"))
        .tooltip(vlag[1])
        .on_mouse_down("left", (e) => { this.punt = { x: e.bounds?.x ?? e.position.x, y: e.bounds?.y ?? e.position.y }; })
        .on_click(() => { const z = Number(settings()?.zoom) || 1, p = this.punt ?? { x: 12, y: 600 }; openOverlay({ mod: "dutchman-scenery", kind: "popup", width: 176, height: 46 + LANDEN.length * 32, at: { x: p.x, y: Math.max(8, p.y - (52 + LANDEN.length * 32) * z) }, props: { kies: voor() } }); })
        .child(div().text_size(19).child(vlag[2]));
    if (air) {
      const L = st === "working" || st === "blocked", wie = a?.address ?? a?.terminal ?? null, w = smal ? 62 : Math.min(236, this.breed - 24), h = w * 0.4, lnd = land(voor());
      if (wie !== this.wie || this.lucht === undefined) { this.wie = wie; this.lucht = L; this.t0 = 0; G.vlucht = null; G.wisselOp = 0; }
      else if (L !== this.lucht) {
        this.lucht = L;
        if (!stil() && window()?.visible !== false) { this.t0 = Date.now(); this.gewisseld = false; G.wisselOp = this.t0 + WISSEL[L ? "op" : "neer"] * 1000; G.vlucht = { op: L, t0: this.t0 }; }
      }
      this.decor();
      const links = smal ? 4 : 14;
      if (this.t0) {
        const t = (Date.now() - this.t0) / 1000, s = houding(L, t), H = baanhoogte(), hoog = 58 * (1 - s.y), q = w / 228;
        G.begin = this.breed;
        const dw = dekWeg(L, t);
        return vak.when(dw < 1, (e) => e.child(losse(dw))).child(wolk(L, t, L ? 2.5 : 0, L ? 3.9 : 1, this.breed, 190, 60) ?? div()).child(baan(s, H))
          .child(div().absolute().left(links + s.x * 18 * q).bottom(0).w(w).h(h + 70).child(div().absolute().left(0).top(hoog).w(w).h(h).child(toestel(lnd, s, w)).children(lampen(w, s.hoek))))
          .children(s.rook > 0 && s.rook < 1.1 ? [0, 1, 2, 3, 4, 5, 6].map((i) => { const r = s.rook - i * 0.07; if (r <= 0) return div(); const m = (4 + r * 17) * q; return div().absolute().left(links + (124 - i * 5 - r * 95) * q).bottom((14 + r * 16 + (i % 3) * 2) * q).size(m).rounded(m / 2).bg("#fffdf6").opacity(Math.max(0, 0.42 - r * 0.45)); }) : [])
          .child(wolk(L, t, L ? 2.9 : 0.1, L ? 4.5 : 1.2, this.breed, 130, 120) ?? div()).when(dw < 1, (e) => e.child(dek(dw))).child(knop);
      }
      const deining = L && !stil() ? Math.sin(Date.now() / 900) * 1.6 + 1.6 : 0;
      G.begin = this.breed;
      return vak.child(klaar(lnd)).when(L, (e) => e.child(losse())).child(div().absolute().left(links).bottom(0).w(w).h(h + 70).child(div().absolute().left(0).top(L ? deining : 58).w(w).h(h)
        .child(image(B + (L ? "vliegtuig-lucht-" : "vliegtuig-grond-") + lnd + ".png").w(w).h(h)).children(L ? lampen(w) : []))).when(L, (e) => e.child(dek())).child(knop);
    }
    this.decor();
    const vol = st && st !== "idle" ? "vol" : "leeg", l = land(voor()), zee = l === "nederland" || l === "rusland", k = smal ? 0.3 : Math.min(0.98, (this.breed - 8) / 330), VK = 1.5 * k, w = 420 * k, h = 230 * k;
    const f = this.f ?? 0;
    // As in real life. On land the well goes straight down; oil comes up through it and leaves at the side, at the red valve, through its own flowline.
    // Netherlands: the wells are the grey tubes in the middle; after the deck the oil takes a separate riser along the leg to the seabed. Russia: that riser runs inside the right concrete leg.
    // Folded, the pump is small but the pipe keeps its size, so the pump stands a little higher.
    const grond = smal ? 54 : 24, buisx = Math.min(this.breed - 15, zee ? (VEL[l][0] - 46 + 0.79 * VEL[l][2]) * k : smal ? 31 : 53 * k + 19), kraan = grond + 64 * k, water = grond + (230 - VEL[l][1] - VEL[l][3]) * k + 6;
    const putx = buisx - 8, py = 34, begin = 44.5 - (G.hoog[linksonder()] ?? 0) - (this.breed - putx - 15), onder = py + 22;
    const buis = (van, tot) => div().absolute().left(buisx - 7).bottom(van).w(14).h(Math.max(0, tot - van)).flex().flex_col().overflow_hidden().children(Array.from({ length: Math.ceil(Math.max(0, tot - van) / 40) }, () => image(`${B}pijp-v-${vol}.png`).w(14).h(40).flex_none())).when(vol === "vol", (x) => x.child(golfNeer(f, begin - 19.5 - (tot - onder))));
    const put = (l === "oman" ? 40.7 : 40) * k, voet = grond + 54 * k;
    const bocht = (n, a, ff = f) => div().absolute().size(22).child(image(`${B}bocht-${n}-${vol}.png`).absolute().left(0).top(0).size(22)).when(vol === "vol", (q) => q.child(golfBocht(n, ff, a).left(0).top(0)));
    // What lies under water shimmers through it.
    const leiding = () => div().absolute().inset_0().opacity(zee ? 0.5 : 1)
      .child(div().absolute().left(putx + 15).right(0).bottom(py).h(14).flex().flex_row().overflow_hidden().children(Array.from({ length: 12 }, () => image(`${B}pijp-h-${vol}.png`).w(40).h(14).flex_none())).when(vol === "vol", (q) => q.child(golfH(f, begin))))
      .child(buis(onder, zee ? water : kraan - 15)).child(bocht("lo", begin - 19.5).left(putx - 7).bottom(py)).child(image(B + "flens-h.png").absolute().left(putx + (smal ? 400 : 60)).bottom(py - 3).w(12).h(20));
    const tee = begin - 19.5 - (kraan - 15 - onder) - 27;
    return vak.when(zee, (e) => e.child(leiding()))
      .when(l === "nederland", (e) => e.child(buis(water, grond + (230 - VEL[l][1] - 0.67 * VEL[l][3]) * k)).child(image(B + "flens-v.png").absolute().left(buisx - 7.5).bottom(water + 22 * k).w(15).h(12)).child(div().absolute().left(buisx - 11).bottom(water - 2).w(22).h(3).rounded(2).bg("#ffffff59")))
      .child(stand(l, this.i ?? 0, k).absolute().left((VEL[l][0] - 46) * k).bottom(grond + (230 - VEL[l][1] - VEL[l][3]) * k))
      .when(!zee, (e) => e.child(div().absolute().left(put - 7).bottom(0).w(14).h(voet).opacity(0.75).flex().flex_col().overflow_hidden().children([0, 1, 2].map(() => image(`${B}pijp-v-${vol}.png`).w(14).h(40).flex_none())).when(vol === "vol", (x) => x.child(golfOp(f, tee - 30 - voet)))).child(image(B + "flens-v.png").absolute().left(put - 7.5).bottom(voet - 6).w(15).h(12)).child(leiding()).child(bocht("rb", tee).left(buisx - 15).bottom(kraan - 15)).child(image(B + "flens-h.png").absolute().left(buisx - 19).bottom(kraan - 10).w(12).h(20)))
      .when(!zee, (e) => e.child(div().absolute().left(229 * k).bottom(grond + 53 * k).w(Math.max(2, 5 * k)).h(118 * k).rounded(2).bg("#b9bcb9").border_1().border_color("#6d6e6b")))
      .when(st === "blocked", (e) => e.child(stand("vlam", this.v ?? 0, VK).absolute().left((zee ? 177 : 201) * k + VEL.vlam[0] * VK).bottom(grond + (zee ? 160 : 168) * k + (VH - VEL.vlam[1] - VEL.vlam[3]) * VK)))
      .child(knop);
  }
}
