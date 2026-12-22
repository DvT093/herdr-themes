// Header above a conversation. Air: title as a tail fin, aircraft on the runway. Oil: gauge, valve and flare on the pipe.
import { View, div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { panes, spaces, props, run, home, layout, shared, setShared, focused, window as win } from "herdr";
import { maat, B, W, land, thuis, livery, theme, teken, keuze, G, stroomt, golfH, stil, wacht, vooraan } from "./wereld.js";
import { DUUR, stand as houding, toestel, lampen, baan as razend, bezig30, schaduw } from "./vlucht.js";
const isPin = () => props()?.role === "pin";
const vraag = (r) => setShared("pins.request", { ...r, seq: Math.random() });
const auto = (n) => !n || /^tb\w+$/.test(n) || /^\d+$/.test(n);
function kolom() { const id = isPin() ? "pin-" + props().terminal : "main"; const z = (n) => (n?.id === id ? [id] : (n?.children ?? []).reduce((r, c, i) => r ?? (z(c) ? [i, n.children.length, n.type] : null), null)); const v = (n) => { for (const c of n?.children ?? []) { if (c.id === "split-area") { const i = c.children.findIndex((x) => JSON.stringify(x).includes(`"id":"${id}"`)); return [i, c.children.length]; } const r = v(c); if (r) return r; } return null; }; return v(layout()) ?? [0, 1]; }
export default class Kop extends View {
  init(_p, cx) {
    this.hot = false; stroomt(this, cx, () => this.ik()?.status === "working");
    cx.timer.every(1000, (cx) => { const v = this.vol(); if (v !== this.v) { this.v = v; cx.notify(); } });
    if (W() !== "air") return;
    const tik = (cx) => {
      const st = this.ik()?.status, L = st === "working" || st === "blocked", zicht = !stil() && win()?.visible !== false;
      if (this.t0 && Date.now() - this.t0 >= DUUR) this.t0 = 0;
      if (this.t0 || L !== this.lucht || this.nog || (L && zicht)) cx.notify();
      this.nog = Boolean(this.t0);
      cx.timer.after(this.t0 ? bezig30() : L && zicht ? wacht() : 150, tik);
    };
    cx.timer.after(400, tik);
  }
  /** How full the context of this conversation is, 0 to 100, or null when Claude hasn't said or the option is off. */
  vol() { return keuze("context") === false ? null : G.ctx?.[this.ik()?.terminal] ?? null; }
  /** The gauge with its needle at that number: one sheet of 21 positions. */
  meter(naam, w, h, v) {
    const i = Math.round(v / 5);
    return div().id("meter").w(w).h(h).flex_none().relative().overflow_hidden().tooltip(`Context filled ${v}%`).child(image(`${B}${naam}.png`).absolute().left(-(i % 7) * 50).top(-Math.floor(i / 7) * 50).w(350).h(150));
  }
  ik() { const p = props(); return panes().find((x) => (isPin() ? x.terminal === p.terminal : x.pane === p.pane)); }
  knop(id, icoon, tip, doe) {
    const t = theme();
    return div().id(id).p(4).rounded(5).text_color(t.foreground).hover((s) => s.bg("#ffffff66")).tooltip(tip).on_click((_e, cx) => { cx.stop_propagation(); doe(); }).child(svg(`mods/dutchman-header/${icoon}.svg`).size(14));
  }
  render() {
    const p = this.ik(), t = theme(), air = W() === "air";
    // A pinned conversation that has ended leaves a hole, so offer a cross to remove it.
    if (!p) return isPin() ? h_flex().id("kop-weg").size_full().px(12).gap(8).items_center().child(div().text_size(13).text_color(t.foreground).child("Closed")).child(this.knop("k-weg", "close", "Remove", () => vraag({ terminal: props().terminal, unpin: true }))) : div().size_full();
    const pin = isPin(), aan = pin ? focused()?.terminal === p.terminal : p.focused, st = p.status;
    const tab = spaces().flatMap((s) => s.tabs ?? []).find((x) => x.id === p.tab)?.name;
    const naam = !auto(tab) ? tab : p.name || p.title || p.program?.name || "shell";
    const vast = pin || JSON.stringify(layout() ?? {}).includes(`"pin-${p.terminal}"`);
    const r = div().id("kop-" + (p.pane ?? p.terminal)).relative().size_full().overflow_hidden().on_size_change((s, cx) => { const w = maat(s.width); if (w !== this.br) { this.br = w; cx.notify(); } G.breed[pin ? "pin-" + p.terminal : "main"] = w; })
      .on_mouse_down("left", () => setShared("pins.drag", { terminal: p.terminal, leaf: pin ? "pin-" + p.terminal : "main", name: naam }))
      .on_hover((h, cx) => { this.hot = h; cx.notify(); }).on_click(() => run("pane.focus", pin ? { terminal: p.terminal } : { pane: p.pane }));
    const knoppen = h_flex().gap(1).items_center()
      .when(Boolean(p.terminal) && !pin, (e) => e.child(this.knop("k-p", vast ? "pin-off" : "pin", vast ? "Unpin" : "Pin beside", () => vraag({ terminal: p.terminal, unpin: vast }))))
      .when(!pin, (e) => e.child(this.knop("k-r", "split-right", "Split right", () => run("pane.split", { direction: "right", pane: p.pane }))).child(this.knop("k-d", "split-down", "Split down", () => run("pane.split", { direction: "down", pane: p.pane })))
        .child(this.knop("k-z", p.zoomed ? "unzoom" : "zoom", "Zoom", () => run("pane.zoom", { pane: p.pane }))))
      .child(this.knop("k-x", "close", "Close (keeps running)", () => vraag(pin ? { terminal: p.terminal, unpin: true } : { close: { terminal: p.terminal, tab: p.tab } })));
    const v = (this.v = this.vol());
    // The buttons are always far right. In the air their place stays free, so the gauge doesn't jump on hover.
    const plek = pin ? 22 : 114;
    const rechts = h_flex().absolute().right(8).top(air ? 4 : 8).h(30).gap(6).items_center().when(st === "blocked" || st === "done", (e) => e.child(teken(st, 1.15, land(thuis(p))))).when(air && v !== null, (e) => e.child(this.meter("fuel", 44, 32, v ?? 0)))
      .when(air, (e) => e.child(h_flex().w(plek).flex_none().justify_end().when(this.hot, (x) => x.child(knoppen)))).when(!air && this.hot, (e) => e.child(knoppen));
    if (air) {
      const huis = thuis(p), lnd = land(huis), merk = livery(huis), lucht = st === "working" || st === "blocked", [i, n] = kolom(), baan = n < 2 ? "06" : "01" + (n < 3 ? "LR" : "LCR")[Math.min(i, n < 3 ? 1 : 2)];
      // The aircraft flies at 46%, makes way for a long title and never reaches the gauge or the buttons. In a narrow pane the title gives in.
      const ruimte = this.br ?? 800, links = Math.max(96, Math.min(naam.length * 6.9 + 64 + 18, ruimte - 112 - plek - (v === null ? 20 : 70))); // direct na de tab: lijnt op aan het begin van de baan, met de hele baan voor zich
      // The slanted left edge of the tab is drawn by the frame (kader.js), because it starts left of this header. A second pane in a split has no frame there, so it draws its own.
      const voor = pin || vooraan(p), pl = voor ? 7 : 12;
      const titel = h_flex().absolute().left(0).bottom(17).h(34).max_w(links).items_center()
        .when(aan, (e) => e.when(!voor, (x) => x.child(div().w(12).h(34).flex_none().relative().overflow_hidden().child(image(B + "tab-rand.png").absolute().left(-3).top(0).w(60).h(34)))).child(div().relative().h(34).pl(voor ? 7 : 0).flex().items_center().bg("#ffffff").min_w(0).flex_shrink_1()
          .child(div().truncate().text_size(13).font_bold().text_color(merk[1]).child(naam))).child(image(B + "vin-r.png").w(34).h(34).flex_none()))
        .when(!aan, (e) => e.child(div().pl(pl).truncate().text_size(13).font_semibold().text_color(t.foreground).child(naam)));
      if (p.terminal !== this.wie || this.lucht === undefined) { this.wie = p.terminal; this.lucht = lucht; this.t0 = 0; }
      else if (lucht !== this.lucht) { this.lucht = lucht; if (!stil() && win()?.visible !== false) this.t0 = Date.now(); }
      const leaf = pin ? "pin-" + p.terminal : "main", q = 112 / 240, vlucht = this.t0 ? houding(lucht, (Date.now() - this.t0) / 1000) : null;
      (G.kop ??= {})[leaf] = { t0: this.t0, op: lucht };
      // In flight the strip is dark glass. During the run the runway rushes by, and it sinks away when the wheels leave it.
      const weg = vlucht ? (lucht ? vlucht.zak : 1 - Math.min(1, (Date.now() - this.t0) / 800)) : lucht ? 1 : 0;
      const jet = vlucht ? div().absolute().left(vlucht.x * 26).top(17 - 15 * vlucht.y).w(112).h(45).child(toestel(lnd, vlucht, 112)).children(lampen(112, vlucht.hoek))
        : div().absolute().left(0).top(lucht ? 2 + (stil() ? 0 : Math.sin(Date.now() / 900 + 1) * 0.8) : 17).w(112).h(45).child(image(B + (lucht ? "vliegtuig-lucht-" : "vliegtuig-grond-") + lnd + ".png").w(112).h(45)).children(lucht ? lampen(112) : []);
      return r.child(div().absolute().left(0).right(0).bottom(0).h(18).overflow_hidden().bg("#14202af0")
          .when(weg < 1, (e) => e.child(div().absolute().inset_0().opacity(1 - weg).child(image(`${B}baan-${baan}.png`).absolute().left(0).top(0).w(1800).h(18))
            .when(Boolean(vlucht), (x) => x.child(razend({ ...vlucht, zak: 0 }, 18, 0, true))))))
        .when(aan, (e) => e.child(div().absolute().left(0).right(0).bottom(17).h(2).bg(merk[0])))
        .child(div().absolute().left(links).top(0).w(160).h(62).children(schaduw(112, vlucht ?? { hoek: 0, y: lucht ? 1 : 0 }, "schaduw-klein", 17, 15)).child(jet))
        .child(titel).child(rechts);
    }
    const vol = st && st !== "idle" ? "vol" : "leeg", stand = { working: "work", blocked: "wait", done: "done" }[st] ?? "idle";
    return r.child(div().absolute().left(0).right(0).bottom(0).h(14).flex().flex_row().overflow_hidden().child(image(`${B}pijp-h-${vol}-lang.png`).w(3072).h(14).flex_none()).when(vol === "vol", (e) => e.child(golfH(this.f ?? 0, 0))))
      .child(image(B + "flens-h.png").absolute().left(26).bottom(-3).w(12).h(20)).child(image(B + "flens-h.png").absolute().right(26).bottom(-3).w(12).h(20))
      .child(h_flex().absolute().left(6).top(5).gap(10).h(36).items_end()
        .child(div().h(27).px(11).mb(5).max_w(300).flex().items_center().rounded(6).when(aan, (e) => e.bg("#ffffff").shadow_sm()).child(div().truncate().text_size(13).font_weight(aan ? 700 : 600).text_color(aan ? "#2b2926" : t.foreground).child(naam)))
        .when(keuze("context") !== false, (e) => e.child(v === null ? image(`${B}meter-${stand}.png`).w(35).h(42).flex_none() : this.meter("druk", 35, 42, v))).child(image(B + "wiel.png").size(29).flex_none())
        .when(st === "blocked", (e) => e.child(image(B + "vlam.png").w(22).h(33).flex_none())))
      .child(rechts);
  }
}
