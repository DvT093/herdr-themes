// Emoji rail (layout this one): "All agents" on top, then one cell per space.
// The sidebar stack next to it shows what the rail picks: all agents, or the
// picked space's tabs (stack "side-stack": child "agents" or "space-tabs").
import { View, div, svg, image } from "gpui-kit";
import { v_flex, ScrollHandle } from "gpui-base";
import { theme, teken, land, W, B, MERK, VLAK, pijl, keuze } from "./wereld.js";
import { Radar } from "./radar.js";
import { spaces, agents, panes, run, hc, notify, openOverlay, shared, setShared, layout, window, settings } from "herdr";

const MARK = { ansi6: "#22a99a", ansi3: "#e3814f", ansi4: "#5b8def", ansi5: "#8b7cf6", ansi2: "#3fae6a", ansi1: "#d9649a" };
function find(node, id) {
  if (node?.id === id) return node;
  for (const c of node?.children ?? []) { const f = find(c, id); if (f) return f; }
  return null;
}
const showing = () => find(layout(), "side-stack")?.active ?? "agents";
const pick = (child) => run("layout.select", { stack: "side-stack", child });

// Folded sidebar (only the rail): a click opens the tabs or the agents in a
// flyout beside the rail instead of the hidden lists.
const sideWidth = () => find(layout(), "sidebar")?.size?.px ?? 316;
const narrow = () => sideWidth() < 160;
const lights = () => window()?.platform === "macos" && !window()?.fullscreen;
const railWidth = () => (lights() ? 76 : 60);
// Same as workspace-chrome's toggle (that one sits in the top row; under the
// traffic lights the toggle is the rail's first cell, this one).
// Slide the sidebar's width (Herdr can't animate a layout size): ease-out, 220 ms.
function slide(cx, from, to, done) {
  const N = 12, D = 220;
  for (let i = 1; i <= N; i++) {
    cx.timer.after(Math.round((D * i) / N), () => {
      const p = i / N, e = 1 - Math.pow(1 - p, 3);
      run("layout.resize", { id: "sidebar", px: Math.round(from + (to - from) * e) });
      if (i === N && done) done();
    });
  }
}
function toggleSidebar(_e, cx) {
  const width = sideWidth();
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
// what = a space id or "eye" (all agents). A click on the cell whose flyout
// just closed (that click closed it) leaves it closed.
function fly(what, e) {
  const gone = shared("rail.flyClosed");
  if (gone && gone.what === what && Date.now() - gone.at < 400) return;
  const y = Math.max(8, (e?.position?.y ?? 60) - 24);
  const x = sideWidth() + 6;
  // The popup's box doesn't follow Herdr's zoom (settings.zoom, 1.2 here); its content does.
  // Box = panel + room for the shadow (12 left, 16 right, 8 top, 28 bottom; see flyPanel).
  const z = Number(settings()?.zoom ?? 1);
  const box = (w, h) => ({ width: Math.ceil((w + 28) * z), height: Math.ceil((h + 36) * z) });
  const at = { x: x - 12, y: y - 8 };
  if (what === "eye") {
    // my-agents: head 41, group header 30, row 30, list padding 6, border 2; Idle rows only when open.
    const list = agents() ?? [];
    const groups = new Set(list.map((a) => a.status)).size;
    const rows = list.filter((a) => a.status !== "idle" || shared("agents.idleOpen")).length;
    const h = 41 + Math.min(420, groups * 30 + rows * 30) + 6 + 2;
    openOverlay({ mod: "dutchman-agents", kind: "popup", frame: "none", ...box(280, h), at, props: { idleFold: true, fly: true } });
  } else {
    // the tabs list: head 41, tab row 30, New tab 28, list padding 6, border 2.
    const n = (spaces().find((s) => s.id === what)?.tabs ?? []).length;
    openOverlay({ mod: "dutchman-tabs", kind: "popup", frame: "none", ...box(264, 41 + n * 30 + 28 + 6 + 2), at, props: { space: what, fly: true } });
  }
}

// Status lamp for "All agents": the most urgent agent state wins.
// [lit colour, dark rim, label]; off = no agents.
const LAMP = {
  blocked: ["#ff4a3d", "#9c1810", "need you"],
  done: ["#3d94ff", "#14509e", "done"],
  working: ["#ffb52e", "#9a5f00", "working"],
  idle: ["#3fd16a", "#16762f", "idle"],
  off: ["#8a9099", "#4a4f57", "no agents"],
};
function lampState(list) {
  for (const s of ["blocked", "done", "working"]) if (list.some((a) => a.status === s)) return s;
  return list.length ? "idle" : "off";
}
// A round LED in a dark bezel: halo, rim, lit dome, specular highlight.
function lamp(state) {
  const [lit, rim] = LAMP[state];
  const on = state !== "off";
  // Soft glow faked with stacked translucent rings (no blur in gpui-kit).
  const a = on ? ["10", "16", "22"] : ["00", "00", "00"];
  const halo = div().absolute().size(32).rounded(16).bg(lit + a[0]).flex().items_center().justify_center()
    .child(div().size(27).rounded(14).bg(lit + a[1]).flex().items_center().justify_center()
      .child(div().size(23).rounded(12).bg(lit + a[2])));
  const dome = div().relative().size(14).rounded(7).bg(on ? lit : rim).border(1).border_color(rim)
    .child(div().absolute().left(1).right(1).bottom(1).h(5).rounded(3).bg(rim + "55"))
    .child(div().absolute().top(2).left(3).w(6).h(4).rounded(3).bg("#ffffff" + (on ? "c8" : "70")));
  const bezel = div().relative().size(20).rounded(10).bg("#2a2e35").border(1).border_color("#00000040").flex().items_center().justify_center()
    .child(dome);
  return div().relative().size(32).flex().items_center().justify_center()
    .child(state === "working" ? halo.loop("opacity", { from: 0.3, to: 1, period: 1400 }) : state === "blocked" ? halo.loop("opacity", { from: 0.5, to: 1, period: 700 }) : halo)
    .child(bezel);
}

// Idle: an eye that follows the pointer, drifts back to the middle when the
// pointer rests, and squeezes shut while you press it.
// Drawn from SVGs (an almond shape needs paths): full-colour sclera, iris and
// lid lines via image(); the lid colour around the almond via a tinted svg()
// mask, so it matches the cell behind it in every theme.
// look = iris offset in px, shut = squeezed, lid = colour behind the eye,
// ink = colour of the closed lid line, slow = long glide back to the middle,
// glow = colour of a pulsing halo (an agent needs input).
const EYE_W = 26, EYE_H = 17, IRIS = 13;
// Theme hover/selected are translucent ("#0000000c"); the lid mask must be
// opaque or the iris and the mask's square show through. Flatten over base.
function solid(over, base) {
  const hex = (c) => { const h = c.replace("#", ""); return [0, 2, 4, 6].map((i) => (i < h.length ? parseInt(h.slice(i, i + 2), 16) : 255)); };
  if (typeof over !== "string" || typeof base !== "string" || !over.startsWith("#") || !base.startsWith("#")) return over;
  const o = hex(over), b = hex(base), a = o[3] / 255;
  return "#" + [0, 1, 2].map((i) => Math.round(o[i] * a + b[i] * (1 - a)).toString(16).padStart(2, "0")).join("");
}
const ART = "mods/dutchman-rail/";
function eye(look, shut, noIris, lid, ink, slow, glow, onMove) {
  const glide = slow ? { duration: 650, easing: "ease-in-out" } : { duration: 90, easing: "ease-out" };
  const ix = EYE_W / 2 - IRIS / 2 + look.x, iy = EYE_H / 2 - IRIS / 2 + 0.5 + look.y;
  // One transition per element: x on the outer div, y inside it (a
  // transition on an image() itself doesn't animate).
  const iris = div().id("rail-eye-iris-x").absolute().left(ix).top(0).w(IRIS).h(EYE_H)
    .transition("left", glide)
    .child(div().id("rail-eye-iris-y").absolute().left(0).top(iy).size(IRIS)
      .transition("top", glide)
      .child(image(ART + "eye-iris.svg").size(IRIS)));
  // Squeeze = a quick crossfade from the open eye to the closed lid line.
  // What this engine animates reliably is opacity on a div around an image;
  // lids sliding over the eye don't work (images paint over tinted svgs and
  // moving elements paint on top), nor does a shrinking clip.
  const fade = { duration: shut ? 70 : 60, easing: shut ? "ease-in" : "ease-out" };
  const openArt = div().id("rail-eye-open").absolute().left(0).top(0).w(EYE_W).h(EYE_H)
    .opacity(shut ? 0 : 1).transition("opacity", fade)
    .child(image(ART + "eye-sclera.svg").absolute().left(0).top(0).w(EYE_W).h(EYE_H));
  const outline = div().id("rail-eye-outline").absolute().left(0).top(0).w(EYE_W).h(EYE_H)
    .opacity(shut ? 0 : 1).transition("opacity", fade)
    .child(image(ART + "eye-lids.svg").w(EYE_W).h(EYE_H));
  const closed = div().id("rail-eye-closed").absolute().left(0).top(0).w(EYE_W).h(EYE_H)
    .opacity(shut ? 1 : 0).transition("opacity", fade)
    .child(image(ART + "eye-closed.svg").w(EYE_W).h(EYE_H));
  // The reflection of the light sits on the cornea and stays put while the
  // iris turns under it (a real catchlight doesn't follow the gaze).
  const glint = div().id("rail-eye-glint").absolute().left(0).top(0).w(EYE_W).h(EYE_H)
    .opacity(shut ? 0 : 1).transition("opacity", fade)
    .child(image(ART + "eye-glint.svg").w(EYE_W).h(EYE_H));
  // The iris is left out from halfway through the squeeze (noIris) and is
  // back at once when opening; fading it doesn't take.
  const almond = div().relative().w(EYE_W).h(EYE_H).flex_none()
    .child(openArt)
    .when(!noIris, (el) => el.child(iris))
    .when(!noIris, (el) => el.child(glint))
    .child(svg(ART + "eye-mask.svg").absolute().left(-5).top(-5).w(EYE_W + 10).h(EYE_H + 10).text_color(lid))
    .child(outline).child(closed);
  // Red glow drawn over the eye with an almond-shaped hole: the lid mask
  // would hide a halo placed behind it.
  const halo = glow && image(ART + "eye-glow.svg").absolute().left(0).top(0).size(36)
    .loop("opacity", { from: 0.45, to: 1, period: 900 });
  return div().id("rail-eye").relative().size(36).flex().items_center().justify_center()
    .on_window_mouse_move(onMove)
    .child(almond)
    .when(glow, (el) => el.child(halo));
}

// Move a tab to another space (drag a tab row onto a space in the rail). Herdr has no
// command for it, so: park each terminal of the tab (its pane goes, the program keeps
// running), label it for the new space and a new tab id, and keep it again: Herdr
// adopts it there as a tab. Then give the tab its name back.
async function moveTab(drag, toSpace) {
  const terms = panes().filter((p) => p.tab === drag.tab && p.terminal).map((p) => p.terminal);
  if (!terms.length) return;
  const newTab = "tb" + Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
  const labelsOf = async (t) => { try { return JSON.parse((await hc(["get", t, "--json"])).stdout).labels ?? {}; } catch { return null; } };
  for (const t of terms) {
    run("terminal.park", { terminal: t });
    // Park clears Herdr's labels once the core has it; label only after that.
    for (let i = 0; i < 40; i++) { const l = await labelsOf(t); if (l && !l["herdr.space"]) break; }
    await hc(["label", t, `herdr.space=${toSpace}`, `herdr.tab=${newTab}`]);
    await hc(["keep", t]);
  }
  const auto = /^tb\w+$/.test(drag.name ?? "") || /^\d+$/.test(drag.name ?? "");
  for (let i = 0; i < 40; i++) {
    if (spaces().some((s) => (s.tabs ?? []).some((x) => x.id === newTab))) { if (!auto) run("tab.rename", { id: newTab, name: drag.name }); return; }
    await hc(["ls", "--json"]);
  }
  notify({ title: "Move tab", body: "The tab did not arrive in the new space. Look in hc ls.", level: "error" });
}

export default class Rail extends View {
  init(_p, cx) {
    this.pressed = null;
    this.scroll = ScrollHandle.new();
    // Keep the active space in view when it changes.
    cx.timer.every(400, () => { const i = spaces().findIndex((w) => w.active); if (i >= 0 && i !== this.shown) { this.shown = i; this.scroll.scroll_to_item(i); } });
    this.over = null;
    this.look = { x: 0, y: 0 };
    this.homeHover = false;
    this.squeeze = false;
    this.slow = false;
    this.lastMove = Date.now();
    // Tab names follow each terminal's title. Runs here because the rail is always
    // shown; the tabs list is not mounted when the sidebar is collapsed.
    cx.timer.every(1000, (cx) => cx.notify());
    if (W() === "air") this.radar = cx.new(Radar);
    // Pointer at rest for 2.5 s: glide the iris back to the middle.
    cx.timer.every(500, (cx) => {
      if (Date.now() - this.lastMove > 2500 && (this.look.x || this.look.y)) {
        this.look = { x: 0, y: 0 }; this.slow = true; cx.notify();
      }
    });
  }

  dot(t, status) {
    const c = status === "blocked" ? t.blocked : t.done;
    return div().absolute().top(3).right(3).size(7).rounded(4).bg(c);
  }

  cell(w, t, i) {
    // Folded: the space you're in always lights up (there's no list beside the rail to say so).
    const on = w.active && (narrow() || showing() === "space-tabs");
    const emoji = (shared("space.emoji") ?? {})[w.id];
    const color = (shared("space.colors") ?? {})[w.id] ?? "ansi6";
    const fill = color.startsWith("#") ? color : (MARK[color] ?? t[color]);
    const icon = emoji
      ? div().h(26).flex().items_center().text_size(22).child(emoji)
      : div().size(26).rounded(6).bg(fill).flex().items_center().justify_center().text_size(14).font_bold().text_color("#ffffff").child([...(w.name ?? "?")][0].toUpperCase());
    const speaks = w.status === "blocked" || w.status === "done";
    // On the shown space the icon opens the emoji picker (as in the spaces grid); elsewhere a click switches.
    const pickEmoji = (e, cx) => {
      cx.stop_propagation();
      this.pressed = null;
      const W = 332, H = 440;
      const b = e.bounds ?? { x: e.position.x - 14, y: e.position.y - 14, width: 28, height: 28 };
      const mid = b.x + b.width / 2;
      const x = Math.max(6, mid - W / 2);
      openOverlay({ mod: "dutchman-emoji", kind: "popup", frame: "none", width: W, height: H, at: { x, y: b.y + b.height + 2 }, props: { space: w.id, arrowX: mid - x - 6 } });
    };
    const fromIndex = this.pressed === null ? -1 : spaces().findIndex((s) => s.id === this.pressed);
    return div().id(`rail-${w.id}`).relative().w(54).h(48).flex_none().rounded(10).flex().items_center().justify_center().cursor_pointer()
      .when(on, (el) => el.bg(MERK()).shadow_md().child(pijl()))
      .when(!on, (el) => el.hover((s) => s.bg(t.hover)))
      // Folded: the space whose tabs float beside the rail.
      .when(!on && narrow() && shared("rail.flyOpen") === w.id, (el) => el.bg(t.hover))
      .tooltip(w.name)
      .when(this.pressed === w.id && this.over !== w.id, (el) => el.opacity(0.5))
      .when(this.pressed !== null && this.over === w.id && this.pressed !== w.id, (el) => el.child(
        div().absolute().left(4).right(4).h(2).bg(t.accent).when(fromIndex < i, (l) => l.bottom(-3)).when(fromIndex > i, (l) => l.top(-3))))
      .on_mouse_down("left", () => { this.pressed = w.id; this.over = w.id; })
      .on_mouse_move((_e, cx) => {
        if (this.pressed !== null && this.over !== w.id) { this.over = w.id; cx.notify(); }
        const drag = shared("rail.tabDrag");
        const want = drag && drag.space !== w.id ? w.id : null;
        if (this.dropOn !== want) { this.dropOn = want; cx.notify(); }
      })
      .on_hover((h, cx) => { if (!h && this.dropOn === w.id) { this.dropOn = null; cx.notify(); } })
      // A tab dragged from the list onto another space: an accent ring, as a drop target.
      .when(this.dropOn === w.id && Boolean(shared("rail.tabDrag")), (el) => el.bg(t.hover).border_2().border_color(t.accent))
      .on_mouse_up("left", (_e, cx) => {
        const drag = shared("rail.tabDrag");
        if (drag && drag.space !== w.id) {
          this.dropOn = null; this.pressed = null; this.over = null;
          setShared("rail.tabDrag", null);
          cx.spawn(async () => moveTab(drag, w.id));
          cx.notify();
          return;
        }
        const from = this.pressed, over = this.over;
        this.pressed = null; this.over = null;
        if (from !== null && over === w.id && from !== w.id) {
          const index = spaces().findIndex((s) => s.id === w.id);
          if (index !== -1) run("space.move", { id: from, index: index + 1 });
        } else if (from === w.id) {
          // Folded: only show the space's tabs; you go there when you pick one.
          if (narrow()) fly(w.id, _e);
          else { run("space.select", { id: w.id }); pick("space-tabs"); }
        }
        cx.notify();
      })
      .on_mouse_down("right", () => openOverlay({ mod: "menu", kind: "popup", width: 200, height: 260, props: { tab: "space", target: { id: w.id } } }))
      .child(div().id(`rail-icon-${w.id}`).rounded(6)
        // Only on the second click: once the space is picked in the rail (its tabs showing).
        .when(on && !narrow(), (el) => el.tooltip(emoji ? "Change emoji" : "Pick an emoji").on_mouse_down("left", pickEmoji).hover((s) => s.opacity(0.75)))
        .child(W() === "air"
          ? div().relative().w(50).h(43).child(image(`${B}staart-${land(w.id)}.png`).absolute().left(0).top(0).w(50).h(43)).when(keuze("space_emoji") !== false, (e) => e.child(div().absolute().left(16).top(13).text_size(16).child(emoji ?? icon)))
          : div().relative().w(50).h(42).child(image(B + "tank.png").absolute().left(0).top(0).w(50).h(42)).child(div().absolute().left(15).top(13).text_size(16).child(emoji ?? icon))))
      .when(speaks, (el) => el.child(div().absolute().top(-3).right(-2).child(teken(w.status, 0.82, land(w.id)))))
      // How many tabs the space holds: small, on the right, vertically centred.
      .when((w.tabs ?? []).length > 0, (el) => el.child(div().absolute().bottom(1).right(1).h(14).min_w(14).px(3).rounded(7).bg("#12303f").flex().items_center().justify_center().text_size(9.5).font_bold().text_color("#ffffff").child(String(w.tabs.length))));
  }

  render() {
    const t = theme();
    const sp = spaces();
    // Folded: the eye lights up only while its flyout is open; the active space carries "where you are".
    const all = narrow() ? shared("rail.flyOpen") === "eye" : showing() === "agents";
    const list = agents() ?? [];
    const state = lampState(list);
    const n = list.filter((a) => a.status === state).length;
    const home = div().id("rail-agents").relative().size(46).flex_none().rounded(10).flex().items_center().justify_center().cursor_pointer()
      .when(all, (el) => el.bg(MERK()).shadow_md().child(pijl()))
      .when(!all, (el) => el.hover((s) => s.bg(t.hover)))
      .tooltip(state === "off" ? "All agents" : `All agents · ${n} ${LAMP[state][2]}`)
      .on_hover((h, cx) => { this.homeHover = h; cx.notify(); })
      // Press = squeeze the lids shut. The rail is a window_drag area, so the
      // press is stopped here (else it drags the window and the squeeze never
      // shows) and the click is handled on release instead of on_click.
      // Lids stay shut while held, and at least 130 ms.
      .on_mouse_down("left", (_e, cx) => {
        cx.stop_propagation();
        this.homePressed = true; this.held = true; this.squeeze = true; this.squeezeAt = Date.now();
        this.irisGone = false;
        cx.timer.after(35, (cx) => { if (this.squeeze) { this.irisGone = true; cx.notify(); } });
        cx.notify();
      })
      .on_mouse_up("left", (e, cx) => { if (this.homePressed) { this.homePressed = false; pick("agents"); if (narrow()) { this.homeHover = false; cx.notify(); fly("eye", e); } } })
      .on_window_mouse_up("left", (_e, cx) => {
        if (!this.held) return;
        this.held = false;
        // The window-wide release can arrive before the eye's own mouse_up,
        // so forget the press a tick later (a release elsewhere is no click).
        cx.timer.after(0, () => { this.homePressed = false; });
        const wait = Math.max(40, 130 - (Date.now() - this.squeezeAt));
        cx.timer.after(wait, (cx) => { if (!this.held) { this.squeeze = false; cx.notify(); } });
      })
      .child(true
        ? (W() === "air" ? this.radar : image(B + "schelp.png").size(44)) : false ? eye(this.look, this.squeeze, this.squeeze && this.irisGone, solid(this.homeHover ? (all ? t.selected : t.hover) : (all ? t.selected : t.chrome), t.chrome), t.foreground, this.slow,
            state === "blocked" ? LAMP.blocked[0] : null, (e, cx) => {
            this.lastMove = Date.now();
            // A popup over the rail swallows the hover-out: drop a stale hover once the
            // pointer is off the cell (46px cell around the 36px eye), so the lid colour
            // matches the cell again and no square shows round the eye.
            const lp = e.local_position;
            if (this.homeHover && (lp.x < -5 || lp.x > 41 || lp.y < -5 || lp.y > 41)) { this.homeHover = false; cx.notify(); }
            const dx = e.local_position.x - EYE_W / 2, dy = e.local_position.y - EYE_H / 2;
            // An eyeball is a sphere, so the reach is round, not a box: clamp to a
            // superellipse (n=4), between a circle and a square, so a corner still goes
            // deep into both seams (0.84 of each axis) without tracing square edges.
            let ax = dx / 90, ay = dy / 90;
            const m = Math.pow(ax ** 4 + ay ** 4, 0.25);
            if (m > 1) { ax /= m; ay /= m; }
            const x = Math.round(ax * 6 * 2) / 2, y = Math.round(ay * 2.5 * 2) / 2;
            if (x !== this.look.x || y !== this.look.y) { this.look = { x, y }; this.slow = false; cx.notify(); }
          })
        : lamp(state));
    const plus = div().id("rail-new").size(36).flex_none().rounded(8).flex().items_center().justify_center().cursor_pointer()
      .text_color(t.dim).hover((s) => s.bg(t.hover).text_color(t.foreground)).tooltip("New space")
      .on_click(() => run("space.new"))
      .child(svg("mods/workspace-chrome/plus.svg").size(14));
    const toggle = div().id("rail-toggle").w(46).h(30).flex_none().rounded(8).flex().items_center().justify_center().cursor_pointer()
      .text_color(t.muted).hover((s) => s.bg(t.hover).text_color(t.foreground)).tooltip(narrow() ? "Expand sidebar" : "Collapse sidebar")
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(toggleSidebar)
      .child(svg("mods/workspace-chrome/sidebar.svg").size(15));
    return v_flex().size_full().bg(t.chrome).items_center().pt(6).gap(6)
      .when(lights(), (el) => el.child(toggle))
      .child(home)
      .child(div().w(26).h(1).flex_none().bg(t.border))
      // More spaces than fit: the cells scroll, the cell for all agents above them stays.
      .child(v_flex().id("rail-list").w_full().flex_1().min_h(0).overflow_y_scroll().track_scroll(this.scroll).items_center().gap(6).pt(4).pb(8)
        .children(sp.map((w, i) => this.cell(w, t, i)))
        .child(plus));
  }
}
