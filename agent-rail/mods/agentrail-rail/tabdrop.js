// Drag a tab onto a space to move it there. The drag can start anywhere that sets "pins.drag"
// or "rail.tabDrag": a row in the tab or agent list, a tab, a pane header.
// Window-wide mouse events, because the see-through layer that follows a drag (the panes mod)
// keeps normal ones from reaching the spaces.
import { div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { spaces, panes, run, hc, notify, openOverlay, closeOverlay, shared, setShared, props, theme } from "herdr";

/** The tab being dragged and the space it's in, or null. */
function dragged() {
  const d = shared("pins.drag") ?? shared("rail.tabDrag");
  if (!d) return null;
  const tab = d.tab ?? panes().find((p) => p.terminal === d.terminal)?.tab;
  const s = spaces().find((x) => (x.tabs ?? []).some((c) => c.id === tab));
  return s ? { tab, name: s.tabs.find((c) => c.id === tab).name, space: s.id } : null;
}
const inside = (p, b) => !b || (p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height);
function aim(view, id, cx) {
  view.dropOn = id;
  setShared("rail.dropOn", id);
  cx.notify();
}
export function over(view, w, e, cx) {
  let d = null;
  if (e.pressed_button === "left" && (shared("pins.drag") || shared("rail.tabDrag")) && e.bounds && inside(e.position, e.bounds) && inside(e.position, view.dropBox)) d = dragged();
  // Another machine can't take over a running program.
  const from = d && spaces().find((s) => s.id === d.space);
  const ok = d && d.space !== w.id && (from?.machine ?? null) === (w.machine ?? null) && panes().some((p) => p.tab === d.tab && p.terminal);
  if (ok) { view.dropDrag = d; if (view.dropOn !== w.id) aim(view, w.id, cx); }
  else if (view.dropOn === w.id) aim(view, null, cx);
}
export function release(view, w, cx, mod) {
  if (view.dropOn !== w.id) return;
  const d = view.dropDrag, from = spaces().find((s) => s.id === d.space);
  aim(view, null, cx);
  setShared("rail.tabDrag", null);
  if ((from?.tabs ?? []).length > 1) cx.spawn(async () => moveTab(d, w.id));
  // A space goes when its last tab leaves, with its name and emoji: ask first.
  else openOverlay({ mod, kind: "dialog", width: 400, height: 150, props: { ask: { ...d, to: w.id, from: from?.name ?? "", dest: w.name } } });
}
/** Makes a space's row or cell take a dropped tab. */
export const takesTab = (el, view, w, mod) => el
  .on_window_mouse_move((e, cx) => over(view, w, e, cx))
  .on_window_mouse_up("left", (_e, cx) => release(view, w, cx, mod));
/** On the scrolling list: spaces scrolled out of sight take nothing. */
export const dropArea = (el, view) => el.on_window_mouse_move((e) => { if (e.bounds) view.dropBox = e.bounds; });

// ---- the question, a dialog of its own ----
/** In init: true when this copy is the question. The answer goes by way of shared: a dialog's own work ends when it closes. */
export function asks(view, cx) {
  if (!props()?.ask) {
    cx.timer.every(200, (cx) => {
      const m = shared("rail.tabMove");
      if (!m) return;
      setShared("rail.tabMove", null);
      if (Date.now() - m.at < 5000) cx.spawn(async () => moveTab(m, m.to));
    });
    return false;
  }
  view.handle = cx.focus_handle();
  view.handle.focus();
  return true;
}
export function question(view) {
  const t = theme(), q = props().ask, shut = () => closeOverlay(props().overlay);
  const yes = () => { setShared("rail.tabMove", { ...q, last: true, at: Date.now() }); shut(); };
  const button = (id, label, bg, fg, go) => h_flex().id(id).h(32).px(14).items_center().rounded(8).border_1().border_color(id === "no" ? t.input : bg).bg(bg).text_color(fg).cursor_pointer().hover((s) => s.opacity(0.88)).on_click(go).child(label);
  return v_flex().id("ask").track_focus(view.handle).size_full().p(18).gap(8).rounded(8).bg(t.popover).text_size(13)
    .on_key_down((e, cx) => { if (e.key === "enter") yes(); else if (e.key === "escape") shut(); else return; cx.stop_propagation(); })
    .child(div().truncate().text_size(15).font_semibold().text_color(t.foreground).child(`Move the last tab of ${q.from}?`))
    .child(div().flex_1().text_color(t.muted).child(`The tab keeps running in ${q.dest}. ${q.from} closes.`))
    .child(h_flex().justify_end().gap(8).text_size(12).child(button("no", "Cancel", t.raised, t.foreground, shut)).child(button("yes", "Move", t.solid, t.solid_foreground, yes)));
}

// Herdr has no command to move a tab to another space, so: park each terminal of the tab (its
// pane goes, the program keeps running), label it for the new space and a new tab id, and keep
// it again: Herdr adopts it there as a tab. Then give the tab its name back.
export async function moveTab(drag, toSpace) {
  const terms = panes().filter((p) => p.tab === drag.tab && p.terminal).map((p) => p.terminal);
  if (!terms.length) return;
  const shown = spaces().find((s) => s.id === drag.space)?.active;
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
    if (spaces().some((s) => (s.tabs ?? []).some((x) => x.id === newTab))) {
      if (!auto) run("tab.rename", { id: newTab, name: drag.name });
      // Its space is gone: go along.
      if (drag.last && shown) { run("space.select", { id: toSpace }); run("tab.select", { id: newTab }); }
      return;
    }
    await hc(["ls", "--json"]);
  }
  notify({ title: "Move tab", body: "The tab did not arrive in the new space. Look in hc ls.", level: "error" });
}
