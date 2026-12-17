// The pipe along one pane: up on the left, down on the right. Empty is glass, full is oil. It flows while the conversation in that pane works.
import { View, div, image } from "gpui-kit";
import { props } from "herdr";
import { maat, B, nu, hier, land, G, stroomt, inPaneel, linksonder, golfOp, golfNeer, golfBocht } from "./wereld.js";
const soort = (st) => (st && st !== "idle" ? "vol" : "leeg");
export default class Pijp extends View {
  init(_p, cx) { const { kant, leaf } = props(); stroomt(this, cx, () => inPaneel(leaf)?.status === "working" || (kant === "l" && nu()?.status === "working" && linksonder() === leaf)); }
  render() {
    const { kant, leaf } = props(), links = kant === "l", vol = soort(inPaneel(leaf)?.status), f = this.f ?? 0, H = G.hoog[leaf] ?? 0, Wk = G.breed[leaf] ?? 0;
    // The bend at the bottom belongs to the pump: it follows the conversation you have open.
    const pomp = links && linksonder() === leaf, pv = soort(nu()?.status), zee = ["nederland", "rusland"].includes(land(hier()?.id));
    const b = (n, v, a) => div().absolute().size(22).child(image(`${B}bocht-${n}-${v}.png`).absolute().left(0).top(0).size(22)).when(v === "vol", (e) => e.child(golfBocht(n, f, a).left(0).top(0)));
    const r = div().id("pijp-" + kant).size_full().relative().overflow_hidden().on_size_change((s, cx) => { const h = maat(s.height); if (links && h !== G.hoog[leaf]) { G.hoog[leaf] = h; cx.notify(); } });
    const buis = div().absolute().top(60).bottom(pomp ? 15 : 6).w(14).flex().flex_col().overflow_hidden().children(Array.from({ length: 50 }, () => image(`${B}pijp-v-${vol}.png`).w(14).h(40).flex_none()))
      .when(vol === "vol", (e) => e.child(links ? golfOp(f, (pomp ? 57 : 48) - H) : golfNeer(f, Wk + 18)));
    const dop = div().absolute().bottom(0).w(18).h(9).rounded(3).bg("#8d8f8c").border_1().border_color("#3b3b38");
    if (!links) return r.child(buis.right(0)).child(b("rb", vol, Wk - 7).right(0).top(40)).child(dop.right(-2));
    return r.child(buis.left(0)).child(b("lb", vol, -20).left(0).top(40))
      .when(pomp, (e) => e.child(b("ro", pv, 44.5 - H).left(0).bottom(0).opacity(zee ? 0.5 : 1)).child(image(B + "flens-v.png").absolute().left(0).bottom(19).w(15).h(12)))
      .when(!pomp, (e) => e.child(dop.left(-2)));
  }
}
