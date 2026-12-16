// A Notion-style emoji picker for a space: suggestions from its name on top,
// search (Dutch and English), every emoji by group, and Remove to go back to
// the colored initial. props { space }. Stored in shared "space.emoji".
import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { spaces, props, closeOverlay, theme, shared, setShared } from "herdr";
import { GROUPS, suggest, search } from "./emoji.js";
import { EVERY } from "./every.js";

export function setEmoji(id, emoji) {
  const map = { ...(shared("space.emoji") ?? {}) };
  if (emoji) map[id] = emoji;
  else delete map[id];
  setShared("space.emoji", map);
}

export default class SpaceEmoji extends View {
  init(_props, cx) {
    this.q = "";
    this.input = InputState.new({ value: "", placeholder: "Search or paste an emoji…" });
    this.input.on("change", (_e, cx) => { this.q = this.input.value(); cx.notify(); });
    this.input.on("submit", () => {
      const first = search(this.q, EVERY)?.[0];
      if (first) this.pick(first);
    });
    this.input.focus();
    cx.timer.after(300, () => this.input.focus());
    this.handle = cx.focus_handle();
  }

  pick(emoji) {
    const p = props();
    setEmoji(p.space, emoji);
    closeOverlay(p.overlay);
  }

  render() {
    const t = theme();
    const p = props() ?? {};
    const space = spaces().find((s) => s.id === p.space);
    const current = (shared("space.emoji") ?? {})[p.space];
    const cell = (e) => div().id(`e-${e}`).size(32).flex_none().flex().items_center().justify_center().rounded(6)
      .text_size(20).cursor_pointer()
      .when(e === current, (el) => el.bg(t.selected))
      .hover((s) => s.bg(t.hover))
      .on_click(() => this.pick(e))
      .child(e);
    const grid = (list) => h_flex().flex_wrap().gap(2).children(list.map(cell));
    const label = (text) => div().pt(10).pb(4).text_size(11).font_medium().text_color(t.dim).child(text);
    const found = search(this.q, EVERY);
    const body = found
      ? [found.length ? grid(found) : div().pt(10).text_size(12).text_color(t.dim).child("Nothing found")]
      : [label("Suggestie"), grid(suggest(space?.name ?? "")), ...GROUPS.flatMap(([name, list]) => [label(name), grid(list.map(([e]) => e))])];
    // A macOS-style popover: an arrow on top pointing at the space's icon.
    const arrowX = (p.arrowX ?? 160) - 11;
    const panel = v_flex().id("space-emoji-panel").flex_1().min_h(0).p(12).bg(t.popover).text_color(t.foreground)
      .rounded(12).border_1().border_color(t.border).shadow_lg()
      .child(h_flex().items_center().gap(8).pb(8)
        .child(div().flex_1().truncate().text_size(12.5).font_semibold().child(space?.name ?? "Space"))
        .when(Boolean(current), (el) => el.child(div().id("e-remove").px(8).h(24).flex().items_center().rounded(6)
          .text_size(12).text_color(t.muted).cursor_pointer().hover((s) => s.bg(t.hover).text_color(t.foreground))
          .on_click(() => this.pick(null)).child("Remove"))))
      .child(Input.new(this.input).h(32).px(10).rounded(8).border_1().border_color(t.input).bg(t.background).text_size(12.5))
      .child(v_flex().id("e-list").flex_1().min_h(0).overflow_y_scroll().children(body));
    return v_flex().id("space-emoji").track_focus(this.handle)
      .on_key_down((e, cx) => { if (e.key === "escape") { closeOverlay(p.overlay); cx.stop_propagation(); } })
      .size_full().min_h(0).px(6).pb(10)
      .child(div().relative().h(11).flex_none()
        .child(svg("mods/agentrail-emoji/arrow.svg").absolute().left(arrowX).top(0).w(22).h(11).text_color(t.border))
        .child(svg("mods/agentrail-emoji/arrow.svg").absolute().left(arrowX + 1.5).top(1.5).w(19).h(10).text_color(t.popover)))
      .child(div().mt(-1).flex_1().min_h(0).flex().flex_col().child(panel));
  }
}
