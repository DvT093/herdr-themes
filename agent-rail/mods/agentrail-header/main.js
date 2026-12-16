// rail-pane (based on pane): the tab's name goes left of the program.
// A pane's header, for layouts that frame their panes:
//   { "tab": "active", "pane": { "header": { "content": { "mod": "agentrail-header" } } } }
// Shows the program's icon (the app's program table), the agent's name or
// the terminal's title, the folder, and the agent's status; buttons split, zoom and close
// this pane. Props from the app: { pane, terminal }. Click: focus the pane.

import { View, div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { panes, spaces, props, run, theme, home, layout, shared, setShared } from "herdr";

// Match the first visible tab frame, including the active child of a stack.
function paneFrame(node) {
  if (!node || node.hidden) return null;
  if (node.content?.tab && node.content.pane) return node.content.pane;
  let children = node.children ?? [];
  if (node.type === "stack") {
    const visible = children.filter(child => !child.hidden);
    children = [visible.find(child => child.id === node.active) ?? visible[0]];
  }
  for (const child of children) {
    const frame = paneFrame(child);
    if (frame) return frame;
  }
  return null;
}

function icon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

function folder(cwd) {
  if (!cwd) return "";
  const h = home();
  return cwd === h ? "~" : cwd.startsWith(h + "/") ? "~" + cwd.slice(h.length) : cwd;
}

export default class Pane extends View {
  init() { this.hovered = false; }

  me() {
    return panes().find((p) => p.pane === props()?.pane);
  }

  button(t, id, icon, command, args) {
    return div()
      .id(id)
      .p(3)
      .rounded(4)
      .text_color(t.dim)
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_click((_e, cx) => {
        cx.stop_propagation();
        run(command, args);
      })
      .child(svg(`mods/agentrail-header/${icon}.svg`).size(14));
  }

  // Pin this tab beside the active one (tab-pins): it stays there while you switch tabs
  // and spaces. tab-pins' probe does the layout edit ("pins.request").
  pinButton(t, p) {
    const pinned = JSON.stringify(layout() ?? {}).includes(`"pin-${p.terminal}"`);
    return div()
      .id(`ph-p-${p.pane}`)
      .p(3)
      .rounded(4)
      .text_color(t.dim)
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .tooltip(pinned ? "Unpin" : "Pin beside")
      .on_click((_e, cx) => {
        cx.stop_propagation();
        setShared("pins.request", { terminal: p.terminal, unpin: pinned, seq: Math.random() });
      })
      .child(svg(`mods/agentrail-header/${pinned ? "pin-off" : "pin"}.svg`).size(14));
  }

  render(cx) {
    const t = theme();
    const p = this.me();
    if (!p) return div();
    const name = p.name || ((p.program?.agent || p.program?.shell) && p.program.name) || p.title || p.program?.name || "shell";
    const pic = icon(p.program, 14, t.dim);
    // The tab's name first (the session's subject), then the program; Herdr's own
    // numbered names (tb…, 3) say nothing and are left out.
    const tabName = spaces().flatMap((s) => s.tabs ?? []).find((x) => x.id === p.tab)?.name;
    const showTab = tabName && !/^tb\w+$/.test(tabName) && !/^\d+$/.test(tabName) && tabName !== name;
    const st = p.status;
    const pane = p.pane;
    const bottom = paneFrame(layout())?.header?.position === "bottom";
    return h_flex()
      .id(`pane-head-${pane}`)
      .size_full()
      .px(10)
      .gap(8)
      .items_center()
      .bg(t.background)
      .when(bottom, el => el.border_t(1))
      .when(!bottom, el => el.border_b(1))
      .border_color(t.border)
      .text_size(12)
      // Drag the head to move the active tab's place among pinned tabs (tab-pins).
      .on_mouse_down("left", () => setShared("pins.drag", { terminal: p.terminal, leaf: "main", name: showTab ? tabName : name }))
      .on_hover((hovered, cx) => { this.hovered = hovered; cx.notify(); })
      .on_click(() => run("pane.focus", { pane }))
      .when(Boolean(pic), (el) => el.child(pic))
      .when(Boolean(showTab), (el) => el.child(div().flex_shrink_1().min_w(0).truncate().font_medium().text_color(t.foreground).child(tabName)))
      .child(div().flex_none().truncate().max_w(260).when(Boolean(showTab), (d) => d.text_color(t.muted)).when(!showTab, (d) => d.font_medium().text_color(t.foreground)).child(name))
      .child(div().flex_1().truncate().text_color(t.dim).child(folder(p.cwd)))
      .when(st === "working", el => el.child(svg("mods/workspace-chrome/spinner.svg").size(12).flex_none().text_color(t.working).spin(900)))
      .when(st === "blocked", el => el.child(div().flex_none().px(6).h(18).flex().items_center().rounded(5).bg(t.blocked + "26").text_size(10.5).font_semibold().text_color(t.blocked).child("Needs you")))
      .when(st === "done", el => el.child(div().size(7).flex_none().rounded(4).bg(t.done)))
      // A pinned tab shows its pin (state, not a control) also without hover.
      .when(!this.hovered && JSON.stringify(layout() ?? {}).includes(`"pin-${p.terminal}"`), el => el.child(svg("mods/agentrail-header/pin.svg").size(13).flex_none().text_color(t.accent)))
      .when(this.hovered, el => el
        .child(this.pinButton(t, p))
        .child(this.button(t, `ph-r-${pane}`, "split-right", "pane.split", { direction: "right", pane }))
        .child(this.button(t, `ph-d-${pane}`, "split-down", "pane.split", { direction: "down", pane }))
        .child(this.button(t, `ph-z-${pane}`, p.zoomed ? "unzoom" : "zoom", "pane.zoom", { pane }))
        // Close the view only: the conversation keeps running in its tab (tab-pins).
        .child(div().id(`ph-x-${pane}`).p(3).rounded(4).text_color(t.dim).hover((s) => s.bg(t.hover).text_color(t.foreground))
          .tooltip("Close (keeps running)")
          .on_click((_e, cx) => { cx.stop_propagation(); setShared("pins.request", { close: { terminal: p.terminal, tab: p.tab }, seq: Math.random() }); })
          .child(svg("mods/agentrail-header/close.svg").size(14))));
  }
}
