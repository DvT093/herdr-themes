// The shown space's tabs, drawn right under the spaces grid (no header, no line):
// they belong to the selected space. Only when the layout passes props.tabs.
import { div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, panes, run, openOverlay, setShared, shared } from "herdr";

// view: the spaces view, which holds which row the pointer is on (a close cross shows on its right, in place of its status).
// spaceId: a space other than the shown one (the rail's flyout); picking a tab there goes to that space.
export function tabRows(t, view, spaceId) {
  const space = spaceId ? spaces().find(p => p.id === spaceId) : spaces().find(p => p.active);
  const go = () => { if (!space.active) run("space.select", { id: space.id }); };
  if (!space) return [];
  const all = panes();
  const status = (s) => {
    if (s === "working") return svg("mods/workspace-chrome/spinner.svg").size(12).mx(1).flex_none().text_color(t.working).spin(900);
    if (s === "blocked") return div().flex_none().px(6).h(18).rounded(5).bg(t.blocked + "26").text_size(10.5).font_semibold().text_color(t.blocked).flex().items_center().child("Needs you");
    if (s === "done") return div().size(7).mx(3).flex_none().rounded(4).bg(t.done);
    return null;
  };
  const row = (c) => {
    const program = all.find(p => p.tab === c.id && p.program?.agent)?.program ?? all.find(p => p.tab === c.id)?.program;
    const name = /^tb\d+$/.test(c.name) || /^\d+$/.test(c.name) ? program?.name ?? "Terminal" : c.name;
    const pic = program?.icon ? (program.tint ? svg(program.icon).size(14).flex_none().text_color(t.muted) : image(program.icon).w(14).h(14).flex_none()) : null;
    const st = status(c.status);
    const hot = view.hotTab === c.id;
    const close = div().id(`st-close-${c.id}`).size(16).flex_none().flex().items_center().justify_center().rounded(4)
      .text_color(t.muted).hover(s => s.bg(t.hover).text_color(t.foreground)).tooltip("Close tab")
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => { cx.stop_propagation(); view.hotTab = null; run("tab.close", { id: c.id }); })
      .child(svg("mods/pane/close.svg").size(12));
    const lead = pic ? div().size(16).flex_none().flex().items_center().justify_center().child(pic) : div().size(16).flex_none();
    // Drag to reorder, the same pattern as the spaces in the rail: the dragged row dims,
    // an accent line shows where it lands, release drops it (tab.move index is 1-based).
    const idx = space.tabs.findIndex(x => x.id === c.id);
    const fromIdx = view.dragTab ? space.tabs.findIndex(x => x.id === view.dragTab) : -1;
    const target = view.dragTab && view.overTab === c.id && view.dragTab !== c.id;
    return h_flex().id(`st-${c.id}`).relative().px(8).h(30).flex_none().rounded(8).items_center().gap(9).cursor_pointer()
      .when(view.dragTab === c.id && view.overTab !== c.id, el => el.opacity(0.5))
      .when(target, el => el.child(div().absolute().left(4).right(4).h(2).bg(t.accent).when(fromIdx < idx, l => l.bottom(-1)).when(fromIdx > idx, l => l.top(-1))))
      .on_mouse_move((_e, cx) => { if (view.dragTab && view.overTab !== c.id) { view.overTab = c.id; cx.notify(); } })
      .on_mouse_up("left", (_e, cx) => {
        const from = view.dragTab;
        if (from && view.overTab === c.id && from !== c.id) run("tab.move", { id: from, index: idx + 1 });
        view.dragTab = null; view.overTab = null; cx.notify();
      })
      // A release outside the list: forget the drag a tick later (the window-wide release comes before the row's own).
      // While this row is dragged, tell tab-pins where the pointer is (drop beside the active tab).
      .on_window_mouse_move((e) => { if (view.dragTab === c.id && shared("pins.drag")) setShared("pins.ptr", { x: e.position.x, y: e.position.y, btn: e.pressed_button ?? null, up: false, seq: Math.random(), src: "tabs" }); })
      .on_window_mouse_up("left", (e, cx) => { if (view.dragTab === c.id && shared("pins.drag")) setShared("pins.ptr", { x: e.position.x, y: e.position.y, btn: null, up: true, seq: Math.random(), src: "tabs" }); })
      .on_window_mouse_up("left", (_e, cx) => { if (view.dragTab) cx.timer.after(0, (cx) => { view.dragTab = null; view.overTab = null; setShared("rail.tabDrag", null); cx.notify(); }); })
      .when(c.active, el => el.bg(t.selected))
      .hover(s => s.bg(t.hover))
      .on_hover((on, cx) => { if (on) view.hotTab = c.id; else if (view.hotTab === c.id) view.hotTab = null; cx.notify(); })
      .on_mouse_down("left", (e) => { if (e.click_count === 2) run("tab.rename", { id: c.id }); else { view.dragTab = c.id; view.overTab = c.id; setShared("rail.tabDrag", { tab: c.id, space: space.id, name: c.name }); const term = (all.find(p => p.tab === c.id && p.program?.agent) ?? all.find(p => p.tab === c.id))?.terminal; if (term) setShared("pins.drag", { terminal: term, tab: c.id, name: c.name }); } })
      .on_click(() => { go(); run("tab.select", { id: c.id }); setShared("pins.reveal", Math.random()); view.picked?.(); })
      .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); openOverlay({ mod: "menu", kind: "popup", width: 200, props: { tab: "tab", target: { id: c.id, space: space.id } } }); })
      .child(lead)
      .child(div().flex_1().min_w(0).truncate().text_color(c.active ? t.foreground : t.muted).child(c.zoomed ? `${name} Z` : name))
      .when(hot, el => el.child(close))
      .when(!hot && Boolean(st), el => el.child(st));
  };
  const add = h_flex().id("st-new").px(8).h(28).flex_none().rounded(8).items_center().gap(9).cursor_pointer()
    .text_color(t.dim).hover(s => s.bg(t.hover).text_color(t.foreground))
    .on_click((_e, cx) => { cx.stop_propagation(); go(); view.picked?.(); openOverlay({ mod: "new-menu", kind: "popup", width: 250, height: 512 }); })
    .child(div().size(16).flex_none().flex().items_center().justify_center().child(svg("mods/workspace-chrome/plus.svg").size(14))).child("New tab");
  return [div().h(6).flex_none(), ...space.tabs.map(row), add];
}
