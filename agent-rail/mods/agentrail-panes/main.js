// tab-pins: show a tab beside the active one (and beside or under other pins), while it
// stays in its own space. Works in every layout adopt.mjs has prepared, and keeps one
// arrangement for all of them (see README.md). Roles (props.role):
//   probe   - right edge of the split area, one per layout. Runs everything: saves and
//             restores the arrangement, follows a tab drag, shows Herdr-style drop zones and,
//             on release, puts the pin in the layout (layout.set).
//   edge    - left edge of the split area: only says where it is (shared "pins.left").
//   head    - tab-pins' own pin header: tab name, program, folder, status, close.
//   layer   - a see-through window over the app while dragging: the drop zone and a label.
//   empty   - what shows when the last view is closed.
// Shared: "pins.tree" the arrangement; "pins.drag" {terminal, tab, name} set by the list that
// started a drag; "pins.request" {terminal} | {terminal, unpin} | {close} from a header button;
// "pins.ptr" the pointer and "pins.zone" the zone under it, during a drag.
import { View, div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { props, run, theme, shared, setShared, layout, panes, spaces, home, openOverlay, closeOverlay, watchFolder, exec, settings, notify, checking, nextCommand } from "herdr";

// Overlay width/height are scaled by the app zoom; positions are not.
const zoom = () => Number(settings()?.zoom) || 1;
import { build, extract, find, frameOf, moveLeaf, pinnedAddrs, placePin, rects, removePin, valid } from "./tree.js";

const TREE = "pins.tree";
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const copy = (x) => JSON.parse(JSON.stringify(x));

// layout.set by way of herdr-app: run() refuses arguments nested deeper than 16 levels,
// and a pin under a pin is deeper than that.
function setLayout(root) {
  return exec("herdr-app", ["do", "layout.set", JSON.stringify({ layout: root })]).then((r) => {
    if (r.code !== 0) notify({ title: "Couldn't change the split", body: (r.stdout || r.stderr).slice(0, 200), level: "error" });
  }).catch((e) => notify({ title: "Couldn't change the split", body: String(e).slice(0, 200), level: "error" }));
}

function folder(cwd) {
  if (!cwd) return "";
  const h = home();
  return cwd === h ? "~" : cwd.startsWith(h + "/") ? "~" + cwd.slice(h.length) : cwd;
}

function activeTab() {
  const s = spaces().find((x) => x.active);
  return s?.tabs?.find((t) => t.active)?.id ?? null;
}

const pinnedIds = (node) => pinnedAddrs(node).map((t) => `pin-${t}`);
const inActiveTab = (addr) => { const tab = activeTab(); return Boolean(tab) && panes().find((p) => p.terminal === addr)?.tab === tab; };

// Like Herdr's own pane drop: the outer third on a side puts it there, the middle swaps.
export function zoneAt(px, py, leaves, drag) {
  if (!drag) return null;
  const tabOf = (addr) => panes().find((p) => p.terminal === addr)?.tab;
  // From a list: a tab that is already the active one has nothing to add.
  if (!drag.leaf && tabOf(drag.terminal) === activeTab()) return null;
  for (const l of leaves) {
    if (px < l.x || px > l.x + l.w || py < l.y || py > l.y + l.h) continue;
    if (l.id === drag.leaf || l.id === `pin-${drag.terminal}`) return null;
    const f = { left: (px - l.x) / l.w, right: (l.x + l.w - px) / l.w, top: (py - l.y) / l.h, bottom: (l.y + l.h - py) / l.h };
    // Edge widths as a share of the pane (Herdr uses a quarter): left/right 0.42,
    // top/bottom 0.28.
    const W = { left: 0.42, right: 0.42, top: 0.28, bottom: 0.28 };
    let edge = Object.entries(f).filter(([k, v]) => v < W[k]).sort((a, b) => a[1] / W[a[0]] - b[1] / W[b[0]])[0];
    edge = edge ? edge[0] : "center";
    if (edge === "center" && l.id === "main" && !drag.leaf) return null;
    const half = { left: [l.x, l.y, l.w / 2, l.h], right: [l.x + l.w / 2, l.y, l.w / 2, l.h], top: [l.x, l.y, l.w, l.h / 2], bottom: [l.x, l.y + l.h / 2, l.w, l.h / 2], center: [l.x, l.y, l.w, l.h] }[edge];
    return { leaf: l.id, edge, rect: half };
  }
  return null;
}

// Any element that sees the pointer during a drag reports it here; the probe's
// timer acts on it (a mod can't import another mod's code, so this goes via shared).
export function pointer(src, pos, btn, up = false) {
  if (!pos) return;
  setShared("pins.ptr", { x: pos.x, y: pos.y, btn: btn ?? null, up, seq: Math.random() });
}

export function drop(zone, drag) {
  const tree = copy(layout());
  if (drag.leaf) moveLeaf(tree, drag.leaf, zone.leaf, zone.edge);
  else placePin(tree, zone.leaf, zone.edge, drag.terminal);
  setLayout(tree);
}

export function unpin(addr) {
  const tree = copy(layout());
  removePin(tree, addr);
  setLayout(tree);
}

export default class TabPins extends View {
  init(_p, cx) {
    this.role = props()?.role ?? "probe";
    this.hovered = false;
    this.zoneKey = null;
    if (this.role === "layer") cx.timer.every(400, () => { if (!shared("pins.drag")) closeOverlay(props().overlay); });
    if (this.role !== "probe" || checking()) return;
    this.name = shared("layout"); // a copy on its way out must not save another layout's tree
    this.hidden = {};
    cx.timer.every(16, () => this.tick());
    cx.timer.every(150, () => { if (shared("layout") === this.name) { this.remember(); this.syncPins(); } });
    cx.spawn(async () => {
      for (;;) if ((await nextCommand()) === "toggle") this.toggle();
    });
  }

  // ---- one arrangement for every layout ----
  // First look: bring the saved arrangement into this layout. After that: save what changes
  // here (a drop, a close, a dragged splitter).
  remember() {
    const root = layout(), here = extract(root);
    if (!here) return;
    let saved = null;
    try { saved = JSON.parse(shared(TREE)); } catch {}
    if (!this.restored) {
      this.restored = true;
      if (find(root, "pins-empty")) { this.emptyTab = activeTab(); this.emptyReveal = shared("pins.reveal"); }
      if (valid(saved) && !same(saved, here)) {
        setLayout(build(copy(root), saved, inActiveTab));
        this.emptyTab = undefined;
        this.settle = Date.now() + 1000;
      }
      return;
    }
    if (this.settle > Date.now() && !same(saved, here)) return; // layout.set still on its way
    this.settle = 0;
    if (valid(here) && !same(saved, here)) setShared(TREE, JSON.stringify(here));
  }
  // The palette's and a key's way: pin the active tab, or unpin it.
  toggle() {
    const tab = activeTab(), mine = panes().filter((p) => p.tab === tab && p.terminal);
    const p = mine.find((x) => x.focused) ?? mine[0];
    if (p) setShared("pins.request", { terminal: p.terminal, unpin: pinnedAddrs(layout()).includes(p.terminal), seq: Math.random() });
  }

  // ---- probe ----
  leaves() {
    const left = shared("pins.left"), b = this.bounds;
    if (left == null || !b) return [];
    return rects(layout(), { x: left, y: b.y, w: b.x - left, h: b.height }, zoom());
  }
  // A drag that starts on the active tab's header moves its view, whatever mod draws that
  // header: the last move without a button says where the press was. Not when the tab has
  // splits: there Herdr's own grip moves the panes.
  headDrag(e) {
    const at = this.free;
    if (e.pressed_button !== "left") { this.free = e.position; return; }
    this.free = null;
    if (!at || shared("pins.drag")) return;
    const root = layout(), f = frameOf(root), m = this.leaves().find((l) => l.id === "main");
    if (!m || at.x < m.x || at.x > m.x + m.w) return;
    const dy = f.bottom ? m.y + m.h - at.y : at.y - m.y;
    if (dy < 0 || dy > f.height * zoom()) return;
    const s = spaces().find((x) => x.active), tab = s?.tabs?.find((t) => t.active), mine = panes().filter((p) => p.tab === tab?.id);
    if (mine.length === 1 && mine[0].terminal) setShared("pins.drag", { terminal: mine[0].terminal, leaf: "main", name: tab.name });
  }
  showZone(zone) {
    const key = zone ? `${zone.leaf}:${zone.edge}` : null;
    if (key === this.zoneKey) return;
    this.zoneKey = key;
    setShared("pins.zone", zone ? { ...zone } : null);
  }
  // A pinned tab that is the active tab is already on screen: its pin steps aside
  // (one terminal has one size) and comes back when another tab is active.
  syncPins() {
    const tab = activeTab();
    for (const id of pinnedIds(layout())) {
      const addr = id.slice(4);
      const hide = panes().find((p) => p.terminal === addr)?.tab === tab;
      if (this.hidden[id] === hide) continue;
      this.hidden[id] = hide;
      run(hide ? "layout.hide" : "layout.show", { id });
    }
  }
  // × in a pane head closes the view only; the conversation keeps running and stays
  // in the sidebar (ending one happens there). Like closing a tab in Obsidian.
  closeView({ terminal, tab }) {
    const inTab = panes().filter((p) => p.tab === tab);
    if (inTab.length > 1) {
      // A Herdr split: it becomes a tab of its own in the sidebar.
      this.pending = { terminal, tab, step: "park" };
      run("terminal.park", { terminal });
      return;
    }
    const tree = copy(layout());
    const pins = pinnedIds(tree);
    if (pins.length) {
      // The first pin takes the place of the closed view and becomes the active tab.
      const id = pins[0], addr = id.slice(4);
      moveLeaf(tree, "main", id, "center");
      removePin(tree, addr);
      setLayout(tree);
      const t = panes().find((p) => p.terminal === addr)?.tab;
      const sp = spaces().find((s) => (s.tabs ?? []).some((x) => x.id === t));
      if (sp && !sp.active) run("space.select", { id: sp.id });
      if (t) run("tab.select", { id: t });
      return;
    }
    // Nothing else on screen: an empty view until a tab is picked in the sidebar.
    const m = find(tree, "main");
    if (!m) return;
    m.node.hidden = true;
    if (!find(tree, "pins-empty")) {
      const i = m.parent.children.findIndex((c) => c.id === "main");
      m.parent.children.splice(i + 1, 0, { id: "pins-empty", type: "block", content: { mod: "agentrail-panes", props: { role: "empty" } } });
    }
    setLayout(tree);
    this.emptyTab = activeTab();
    this.emptyReveal = shared("pins.reveal");
  }
  reveal() {
    const tree = copy(layout());
    const m = find(tree, "main"), e = find(tree, "pins-empty");
    if (m) delete m.node.hidden;
    if (e) e.parent.children = e.parent.children.filter((c) => c.id !== "pins-empty");
    setLayout(tree);
    this.emptyTab = undefined;
  }
  stepPending() {
    const q = this.pending;
    if (!q) return;
    const has = panes().some((p) => p.terminal === q.terminal);
    if (q.step === "park" && !has) { q.step = "keep"; run("terminal.keep", { terminal: q.terminal }); }
    else if (q.step === "keep" && has) { this.pending = null; run("tab.select", { id: q.tab }); }
  }
  tick() {
    this.stepPending();
    if (this.emptyTab !== undefined && (activeTab() !== this.emptyTab || shared("pins.reveal") !== this.emptyReveal)) this.reveal();
    const req = shared("pins.request");
    if (req && req.seq !== this.reqSeq) {
      this.reqSeq = req.seq;
      setShared("pins.request", null);
      if (req.close) this.closeView(req.close);
      else if (req.unpin) unpin(req.terminal);
      else {
        drop({ leaf: "main", edge: "right" }, { terminal: req.terminal });
        notify({ title: "Pinned", body: "It stays on the right when you open another tab." });
      }
    }
    const drag = shared("pins.drag");
    const p = shared("pins.ptr");
    if (!drag) { if (this.layer) { closeOverlay(this.layer); this.layer = null; } this.start = null; return; }
    if (!p || p.seq === this.seq) return;
    this.seq = p.seq;
    if (p.up) { this.release(p.x, p.y); return; }
    // No button held: the release was missed (a click, or let go outside the window).
    // End the drag without dropping, so no tab hangs on the pointer.
    // When a zone was showing, the user let go over it: place the tab there instead of making them drag again.
    if (!p.btn) { const z = shared("pins.zone"); if (this.layer && z) this.release(p.x, p.y, z); else this.cancel(); return; }
    this.move(p.x, p.y);
  }
  // One see-through layer over the window draws the drop zone and a label with the
  // tab's name at the pointer, once the pointer really moves.
  showLayer(x, y) {
    if (!this.start) this.start = { x, y };
    if (this.layer || Math.hypot(x - this.start.x, y - this.start.y) < 6) return;
    this.layer = openOverlay({ mod: "agentrail-panes", kind: "window", frame: "none", at: { x: 0, y: 0 }, width: 1, height: 1, props: { role: "layer" } });
  }
  move(x, y) {
    this.showLayer(x, y);
    this.showZone(zoneAt(x, y, this.leaves(), shared("pins.drag")));
  }
  cancel() {
    this.showZone(null);
    if (this.layer) { closeOverlay(this.layer); this.layer = null; }
    this.start = null;
    setShared("pins.drag", null);
    setShared("pins.ptr", null);
  }
  release(x, y, gemist) {
    const drag = shared("pins.drag");
    // A click (no real move) never drops.
    // A click in a list while nothing is open: show that tab, also when it was the active one.
    if (!this.layer && this.emptyTab !== undefined && !drag?.leaf) this.reveal();
    const zone = drag && this.layer ? (gemist ?? zoneAt(x, y, this.leaves(), drag)) : null;
    this.showZone(null);
    if (this.layer) { closeOverlay(this.layer); this.layer = null; }
    this.start = null;
    if (zone) drop(zone, drag);
    setShared("pins.drag", null);
    setShared("pins.ptr", null);
  }
  // ---- head ----
  me() { return panes().find((p) => p.terminal === props()?.terminal); }
  render(cx) {
    const t = theme();
    if (this.role === "empty") {
      return div().size_full().flex().flex_col().items_center().justify_center().gap(6).rounded(10).border_1().border_color(t.border).bg(t.background)
        .child(div().text_size(14).font_medium().text_color(t.muted).child("No tab open"))
        .child(div().text_size(12.5).text_color(t.dim).child("Pick a tab in the sidebar."));
    }
    if (this.role === "layer") {
      const z = zoom();
      const a = (t.accent ?? "#3b82f6").slice(0, 7);
      const zone = shared("pins.zone");
      const p = shared("pins.ptr");
      const name = shared("pins.drag")?.name ?? "Tab";
      const prog = panes().find((x) => x.terminal === shared("pins.drag")?.terminal)?.program;
      const pic = prog?.icon ? (prog.tint ? svg(prog.icon).size(14).flex_none().text_color(t.muted) : image(prog.icon).w(14).h(14).flex_none()) : null;
      return div().size_full().relative()
        .when(Boolean(zone), (el) => el.child(div().absolute().left(zone.rect[0] / z).top(zone.rect[1] / z).w(zone.rect[2] / z).h(zone.rect[3] / z).bg(a + "2e").border_2().border_color(a)))
        // The dragged tab looks like its row in the tab list (the tabs list): icon, name, 30 px,
        // radius 8, selected background (mixed onto the sidebar colour: theme selected is see-through).
        .when(Boolean(p), (el) => el.child(div().absolute().left((p.x + (shared("rail.dropOn") ? 36 : -20)) / z).top((p.y - 15) / z).w(264).rounded(8).bg(t.chrome).shadow_lg()
          .child(h_flex().px(8).h(30).rounded(8).items_center().gap(9).bg(t.selected).text_size(13).text_color(t.foreground)
            .child(div().size(16).flex_none().flex().items_center().justify_center().when(Boolean(pic), (d) => d.child(pic)))
            .child(div().flex_1().min_w(0).truncate().child(name)))));
    }
    if (this.role === "probe") {
      return div().id("pins-probe").size_full()
        .on_window_mouse_move((e) => {
          if (e.bounds) this.bounds = e.bounds;
          this.headDrag(e);
          if (!shared("pins.drag")) return;
          pointer("probe", e.position, e.pressed_button);
        })
        .on_window_mouse_up("left", (e) => { if (shared("pins.drag")) pointer("probe", e.position, null, true); });
    }
    if (this.role === "edge") {
      return div().id("pins-edge").size_full().on_window_mouse_move((e) => {
        const x = e.bounds ? e.bounds.x + e.bounds.width : null;
        if (x !== null && x !== shared("pins.left")) setShared("pins.left", x);
      });
    }
    // head
    const addr = props()?.terminal;
    const p = this.me();
    const tabName = p ? spaces().flatMap((s) => s.tabs ?? []).find((x) => x.id === p.tab)?.name : null;
    const prog = p?.program;
    const name = p ? (p.name || ((prog?.agent || prog?.shell) && prog.name) || p.title || prog?.name || "shell") : "Closed";
    const showTab = tabName && !/^tb\w+$/.test(tabName) && !/^\d+$/.test(tabName) && tabName !== name;
    const pic = prog?.icon ? (prog.tint ? svg(prog.icon).size(14).flex_none().text_color(t.dim) : image(prog.icon).w(14).h(14).flex_none()) : null;
    const st = p?.status;
    return h_flex().id(`pin-head-${addr}`).size_full().px(10).gap(8).items_center()
      .bg(t.background).border_b(1).border_color(t.border).text_size(12)
      // Drag the head to move this pin beside another pane, or swap (center).
      .on_mouse_down("left", () => setShared("pins.drag", { terminal: addr, leaf: `pin-${addr}`, name: tabName || name }))
      .on_hover((h, cx) => { this.hovered = h; cx.notify(); })
      .on_click(() => run("pane.focus", { terminal: addr }))
      .when(Boolean(pic), (el) => el.child(pic))
      .when(Boolean(showTab), (el) => el.child(div().flex_shrink_1().min_w(0).truncate().font_medium().text_color(t.foreground).child(tabName)))
      .child(div().flex_none().truncate().max_w(260).when(Boolean(showTab), (d) => d.text_color(t.muted)).when(!showTab, (d) => d.font_medium().text_color(t.foreground)).child(name))
      .child(div().flex_1().truncate().text_color(t.dim).child(folder(p?.cwd)))
      .when(st === "working", (el) => el.child(svg("mods/workspace-chrome/spinner.svg").size(12).flex_none().text_color(t.working).spin(900)))
      .when(st === "blocked", (el) => el.child(div().flex_none().px(6).h(18).flex().items_center().rounded(5).bg(t.blocked + "26").text_size(10.5).font_semibold().text_color(t.blocked).child("Needs you")))
      .when(st === "done", (el) => el.child(div().size(7).flex_none().rounded(4).bg(t.done)))
      .when(this.hovered || !p, (el) => el.child(div().id(`pin-x-${addr}`).p(3).rounded(4).text_color(t.dim)
        .hover((s) => s.bg(t.hover).text_color(t.foreground)).tooltip("Close (keeps running)")
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .on_click((_e, cx) => { cx.stop_propagation(); unpin(addr); })
        .child(svg("mods/agentrail-panes/close.svg").size(14))));
  }
}
