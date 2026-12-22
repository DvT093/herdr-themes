import { View, div, image, svg } from "gpui-kit";
import { theme, teken, land, W, B, MERK, VLAK } from "./wereld.js";
import { h_flex, v_flex } from "gpui-base";
import { run, props, window, shared, setShared, updates, layout } from "herdr";

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

// The sidebar's rail goes by its width, not a flag: dragging its edge narrows it too.
const narrow = () => (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;

// macOS traffic lights take the top row, except in full screen (split view).
const lights = () => window()?.platform === "macos" && !window()?.fullscreen;
// Folded = only the rail: 60px, or 76px under the traffic lights.
const railWidth = () => (lights() ? 88 : 72);
const hidden = (id) => Boolean(find(layout(), id)?.hidden);

// Fold to the rail (lists and Claude block hidden), or back to the width it had.
// Same code in the rail (its toggle under the traffic lights).
// Only layout this one has a rail with lists beside it; other layouts keep the old toggle.
const railLayout = () => Boolean(find(layout(), "lists"));
// Slide the sidebar's width (Herdr can't animate a layout size): ease-out, 220 ms.
function slide(cx, from, to, done) {
  const N = 8, D = 200; // minder stappen: elke stap tekent het hele venster opnieuw
  for (let i = 1; i <= N; i++) {
    cx.timer.after(Math.round((D * i) / N), () => {
      const p = i / N, e = 1 - Math.pow(1 - p, 3);
      run("layout.resize", { id: "sidebar", px: Math.round(from + (to - from) * e) });
      if (i === N && done) done();
    });
  }
}
function toggleSidebar(_e, cx) {
  if (!railLayout()) {
    if (!narrow()) setShared("sidebar.width", find(layout(), "sidebar")?.size?.px);
    setShared("sidebar.collapsed", !narrow());
    run("layout.resize", { id: "sidebar", px: narrow() ? (shared("sidebar.width") ?? 268) : window()?.platform === "macos" ? 76 : 44 });
    return;
  }
  const width = find(layout(), "sidebar")?.size?.px;
  const fold = !narrow();
  if (fold) setShared("sidebar.width", width);
  // Mods edited before the rail went by width still read the flag.
  setShared("sidebar.collapsed", fold);
  if (!cx) {
    if (fold) { run("layout.hide", { id: "lists" }); run("layout.resize", { id: "rail", px: railWidth() }); run("layout.resize", { id: "sidebar", px: railWidth() }); }
    else { run("layout.show", { id: "lists" }); run("layout.resize", { id: "rail", px: 60 }); run("layout.resize", { id: "sidebar", px: shared("sidebar.width") ?? 268 }); }
    return;
  }
  if (fold) {
    // The lists slide out of sight with the edge, then go.
    slide(cx, width, railWidth(), () => { run("layout.hide", { id: "lists" }); run("layout.resize", { id: "rail", px: railWidth() }); });
  } else {
    run("layout.show", { id: "lists" });
    run("layout.resize", { id: "rail", px: 60 });
    slide(cx, width, shared("sidebar.width") ?? 268);
  }
}

export default class WorkspaceChrome extends View {
  init(_p, cx) {
    // Going in or out of full screen while folded: fit the rail to the traffic lights.
    if (props()?.footer) return;
    cx.timer.every(1000, () => {
      if (!find(layout(), "lists")) return;
      const w = find(layout(), "sidebar")?.size?.px;
      if (narrow() && shared("sidebar.collapsed") && w !== railWidth()) {
        run("layout.resize", { id: "rail", px: railWidth() });
        run("layout.resize", { id: "sidebar", px: railWidth() });
      }
      if (narrow() && shared("sidebar.collapsed") && !hidden("lists")) run("layout.hide", { id: "lists" });
      if (!narrow() && hidden("lists")) run("layout.show", { id: "lists" });
    });
  }
  button(id, label, action) {
    const t = theme();
    return div().id(id).size(26).flex_none().flex().items_center().justify_center().rounded(6).text_color(t.muted).hover(s => s.bg(t.hover).text_color(t.foreground))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(action).child(label);
  }
  render() {
    const t = theme();
    const collapsed = narrow();
    if (props()?.footer) {
      const row = (id, icon, label, dim, action) => h_flex().id(id).h(28).px(8).gap(9).items_center().rounded(8)
        .when(collapsed, el => el.relative().w(32).px(0).justify_center().tooltip(label))
        .text_color(dim ? t.dim : t.muted).hover(s => s.bg(t.hover).text_color(t.foreground)).cursor_pointer()
        .on_click(action).child(svg(`mods/dutchman-titlebar/${icon}.svg`).size(14))
        .when(!collapsed, el => el.child(label));
      const ready = div().size(6).rounded_full().bg(t.accent);
      return v_flex().size_full().bg(t.chrome).border_t(1).border_color(t.border).px(8).pt(4).pb(8).text_size(13)
        .when(collapsed, el => el.px(0).items_center())
        .child(row("settings", "settings", "Settings", false, () => run("app.settings"))
          .when(Boolean(updates().app.ready), el => el.child(collapsed ? ready.absolute().top(5).right(6) : ready)))
        .child(row("machine", "plus", "Add machine", true, () => run("mod.open", { name: "machine-add" })));
    }
    if (!railLayout()) return h_flex().size_full().bg(t.chrome).pl(collapsed ? 6 : 14).pr(10).gap(4).items_center().text_size(13.5)
      .when(window()?.platform === "macos" && !window()?.fullscreen && !collapsed, el => el.pl(76))
      .when(!collapsed, el => el.child(h_flex().flex_1().gap(8).items_center().child(image("frame/welcome/herdr.png").size(20).rounded(5)).child(div().font_semibold().text_color(t.foreground).child("Herdr"))))
      .when(!collapsed, el => el.child(this.button("search", svg("mods/dutchman-titlebar/search.svg").size(15), () => run("mod.open", { name: "picker" }))))
      .when(!(collapsed && window()?.platform === "macos"), el => el.child(this.button("sidebar-toggle", svg("mods/dutchman-titlebar/sidebar.svg").size(15), toggleSidebar)));
    const toggle = this.button("sidebar-toggle", svg("mods/dutchman-titlebar/sidebar.svg").size(15), toggleSidebar).tooltip(collapsed ? "Expand sidebar" : "Collapse sidebar");
    // Folded: the toggle alone, centred over the 60px rail (same spot as open, so it holds still while sliding). Under the traffic lights the rail shows it.
    if (collapsed) return h_flex().size_full().bg(t.chrome).items_center().pl(17).when(!lights(), el => el.child(toggle));
    // Open: the toggle sits over the rail (where it stays when folded), then logo, name and search.
    // Under the traffic lights the toggle is the rail's first cell instead.
    return h_flex().size_full().bg(t.chrome).pr(10).gap(4).items_center().text_size(13.5)
      .when(lights(), el => el.pl(76))
      .when(!lights(), el => el.pl(17).child(div().mr(6).child(toggle)))
      .child(h_flex().flex_1().gap(8).items_center().child(image("frame/welcome/herdr.png").size(20).rounded(5)).child(div().font_semibold().text_color(t.foreground).child("Herdr")))
      .child(this.button("search", svg("mods/dutchman-titlebar/search.svg").size(15), () => run("mod.open", { name: "picker" })));
  }
}
