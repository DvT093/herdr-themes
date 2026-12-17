import Held from "./held.js";
import Pijp from "./pijp.js";
import Kader from "./kader.js";
import { View, div } from "gpui-kit";
import { props } from "herdr";
import { maat, G, W } from "./wereld.js";
import { grond, onder } from "./vlucht.js";
// The strip at the far right is as high as the window, minus the bottom row (34).
class Niks { render() { return div().id("rand").size_full().on_size_change((s) => { G.vh = maat(s.height) + 34; }); } }
/** Beside the usage: the rushing runway and the cloud deck run on under the panes. */
class Leeg {
  init(_p, cx) { if (W() === "air") grond(this, cx); }
  render() { return onder(div().id("grond").size_full().relative().overflow_hidden().on_size_change((s) => { G.onder = maat(s.width); }), G.begin ?? 300); }
}
// One mod, four roles: props { rol: "held" (scene) | "pijp" (pipe) | "kader" (frame) | "leeg" (empty) }
export default class Beeld extends View {
  init(p, cx) { const K = { pijp: Pijp, kader: Kader, leeg: Leeg, niks: Niks }[props()?.rol] ?? Held; this.k = new K(); this.k.init?.(p, cx); }
  render(cx) { return this.k.render.call(this.k, cx) ?? div(); }
}
