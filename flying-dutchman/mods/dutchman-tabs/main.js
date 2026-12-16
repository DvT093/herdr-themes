// The picked space's tabs, beside the emoji rail (layout this one).
// Header: the space's emoji and name; rows from tabs-list.js.
import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, teken, land, W, B, MERK, VLAK } from "./wereld.js";
import { tabRows } from "./tabs-list.js";
import { spaces, shared, setShared, openOverlay, closeOverlay, props } from "herdr";

// The rail's flyout (props.fly, popup with frame "none"): its own panel, which
// fades in and slides 8px from the rail, as one piece.
function flyPanel(view, t, body) {
  // Room around the panel for its shadow (shadow_lg reaches ~25px down): the popup clips at its edge.
  return div().pl(12).pr(16).pt(8).pb(28).child(div().id("fly-slide").relative().left(view.flyIn ? 0 : -8).transition("left", { duration: 200, easing: "ease-out" })
    .child(div().id("fly-fade").opacity(view.flyIn ? 1 : 0).transition("opacity", { duration: 160, easing: "ease-out" })
      .child(div().w(264).bg(t.popover ?? t.chrome).rounded(10).border_1().border_color(t.border).shadow_lg().overflow_hidden().child(body))));
}

export default class SpaceTabs extends View {
  init(_p, cx) {
    this.hotTab = null;
    this.flyIn = false;
    if (props()?.fly) cx.timer.after(16, (cx) => { this.flyIn = true; cx.notify(); });
    if (props()?.fly) setShared("rail.flyOpen", props().space);
  }
  // In the rail's flyout (props.overlay): close after a tab is picked, and tell
  // the rail when it went, so a second click on the same space closes it.
  picked() {
    if (props()?.overlay) closeOverlay(props().overlay);
  }
  close() {
    if (props()?.fly) setShared("rail.flyOpen", null);
    if (props()?.overlay) setShared("rail.flyClosed", { what: props().space, at: Date.now() });
  }
  render() {
    const t = theme();
    // In the rail's flyout: the space that was clicked (not necessarily the shown one).
    const s = props()?.fly ? spaces().find((p) => p.id === props().space) : spaces().find((p) => p.active);
    const emoji = s ? (shared("space.emoji") ?? {})[s.id] : null;
    const body = v_flex().size_full().min_h(0).bg(VLAK()).rounded(12).when(!props()?.overlay, (el) => el.border_t(1).border_color(t.border)).text_size(13)
      .child(h_flex().px(16).h(41).pt(14).pb(5).flex_none().gap(7).items_center().text_size(12.5).font_bold().text_color(t.muted)
        .when(Boolean(s), (el) => el.child(div().id("rt-emoji").rounded(5).cursor_pointer().text_size(14)
          .tooltip(emoji ? "Change emoji" : "Pick an emoji").hover((x) => x.opacity(0.75))
          .on_mouse_down("left", (e, cx) => {
            cx.stop_propagation();
            const W = 332, H = 440;
            const b = e.bounds ?? { x: e.position.x - 10, y: e.position.y - 10, width: 20, height: 20 };
            const mid = b.x + b.width / 2;
            const x = Math.max(6, mid - W / 2);
            openOverlay({ mod: "dutchman-emoji", kind: "popup", frame: "none", width: W, height: H, at: { x, y: b.y + b.height + 2 }, props: { space: s.id, arrowX: mid - x - 6 } });
          })
          .child(emoji ?? "☺")))
        .child(div().truncate().child(s?.name ?? "No space")))
      // In the flyout the popup takes the content's height, so the list keeps its own (no flex_1).
      .child(v_flex().id("rt-list").px(8).when(!props()?.overlay, (el) => el.flex_1().min_h(0).overflow_y_scrollbar()).when(Boolean(props()?.overlay), (el) => el.pb(6))
        .children(s ? tabRows(t, this, props()?.fly ? s?.id : undefined).slice(1) : []));
    return props()?.fly ? flyPanel(this, t, body) : body;
  }
}
