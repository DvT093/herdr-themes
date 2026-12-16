// Layout edits for pinned tabs: a tab shown beside the active tab, without leaving its
// own space. Pure: no herdr or gpui imports (tree.test.mjs runs it with node).
//
// A layout that supports pins has (adopt.mjs puts it there):
//   split-box (row): [ pins-edge 1px | split-area (row) | pins-probe 1px ]
// Everything inside split-area is ours: "main" (the active tab), pins (a framed column: a
// head over a terminal block, id "pin-<addr>") and containers (ids "pins-..."). The
// arrangement is kept outside the layout (shared "pins.tree"), so every layout shows the same.
export const AREA = "split-area";

/** How this layout frames its panes: pins get the same frame. */
export function frameOf(root) {
  const pane = find(root, "main-tab")?.node?.content?.pane ?? {};
  return {
    gap: 8,
    paint: {
      background: pane.background ?? "background",
      ...(pane.border ? { border: pane.border } : {}),
      ...(pane.radius != null ? { radius: pane.radius } : {}),
      ...(pane.focus ? { focus: { border: pane.focus } } : {}),
    },
    height: pane.header?.height ?? 30,
    bottom: pane.header?.position === "bottom",
    head: find(root, "pins-probe")?.node?.content?.props?.head ?? "dutchman-panes",
  };
}

const freshId = () => `pins-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const weight = (n) => n.size?.weight ?? 1;
const round = (w) => Math.round(w * 1000) / 1000;

/** The arrangement in split-area, without anything a layout decides (look, hidden, ids). */
export function extract(root) {
  const found = find(root, AREA)?.node;
  if (!found) return null;
  const area = JSON.parse(JSON.stringify(found));
  tidy(area);
  const walk = (n) => {
    if (n.id === "main") return { leaf: "main", w: round(weight(n)) };
    if (n.id?.startsWith("pin-")) return { leaf: n.id, w: round(weight(n)) };
    if (n.id === AREA || (n.id?.startsWith("pins-") && n.children)) {
      return { type: n.type, w: n.id === AREA ? 1 : round(weight(n)), children: n.children.map(walk).filter(Boolean) };
    }
    return null; // the empty view
  };
  return walk(area);
}

/** Puts a saved arrangement in this layout's split-area, in this layout's own look. */
export function build(root, saved, hidden = () => false) {
  const area = find(root, AREA)?.node, main = find(root, "main")?.node;
  if (!area || !main || !valid(saved)) return root;
  const frame = frameOf(root);
  const make = (s) => {
    if (s.leaf === "main") { delete main.hidden; main.size = { weight: s.w }; return main; }
    if (s.leaf) {
      const u = { ...unit(s.leaf.slice(4), frame), size: { weight: s.w } };
      if (hidden(s.leaf.slice(4))) u.hidden = true;
      return u;
    }
    return { id: freshId(), type: s.type, gap: frame.gap, size: { weight: s.w }, children: s.children.map(make) };
  };
  area.type = saved.type;
  area.gap = frame.gap;
  area.children = saved.children.map(make);
  return root;
}

/** A saved arrangement is usable when it shows the active tab once and no pin twice. */
export function valid(saved) {
  const seen = [];
  const ok = (s) => s && (s.leaf ? (seen.push(s.leaf), s.w > 0) : ["row", "column"].includes(s.type) && s.children?.length > 0 && s.children.every(ok));
  return Boolean(saved?.children && ok(saved) && seen.filter((x) => x === "main").length === 1 && new Set(seen).size === seen.length);
}

/** Where every visible leaf is, from the area's box { x, y, w, h } (window px). */
export function rects(root, box, zoom = 1) {
  const area = find(root, AREA)?.node, out = [];
  const shown = (n) => !n.hidden && (!n.id?.startsWith("pins-") || !n.children || n.children.some(shown));
  const walk = (n, b) => {
    if (n.id !== AREA && !(n.id?.startsWith("pins-") && n.children)) { out.push({ id: n.id, ...b }); return; }
    const kids = n.children.filter(shown), row = n.type === "row", gap = (n.gap ?? 0) * zoom;
    const total = kids.reduce((s, k) => s + weight(k), 0), room = (row ? b.w : b.h) - gap * (kids.length - 1);
    let at = row ? b.x : b.y;
    for (const k of kids) {
      const len = (room * weight(k)) / total;
      walk(k, row ? { x: at, y: b.y, w: len, h: b.h } : { x: b.x, y: at, w: b.w, h: len });
      at += len + gap;
    }
  };
  if (area) walk(area, box);
  return out.filter((r) => r.id === "main" || r.id?.startsWith("pin-"));
}

export function find(node, id, parent = null) {
  if (!node) return null;
  if (node.id === id) return { node, parent };
  for (const c of node.children ?? []) {
    const r = find(c, id, node);
    if (r) return r;
  }
  return null;
}

export function unit(addr, frame) {
  const head = { id: `pinh-${addr}`, type: "block", size: { px: frame.height }, content: { mod: frame.head, props: { role: frame.head === "dutchman-panes" ? "head" : "pin", terminal: addr } } };
  const term = { id: `pint-${addr}`, type: "block", content: { terminal: addr } };
  // A pane here sits in a frame: left, right and bottom.
  const side = (kant) => ({ id: `kader-${kant}-${addr}`, type: "block", size: { px: 8 }, content: { mod: "dutchman-scenery", props: { rol: "kader", kant, leaf: `pin-${addr}` } } });
  return { id: `pin-${addr}`, type: "column", gap: 0, resizable: false, children: [{ id: `pinr-${addr}`, type: "row", gap: 0, resizable: false, children: [side("l"), { id: `pinb-${addr}`, type: "column", resizable: false, ...frame.paint, children: [head, term] }, side("r")] }, side("o")] };
}

const ourBox = (n) => Boolean(n.id?.startsWith("pins-") && n.children);

// Containers of ours left empty go; one left with a single child gives its place and size to it.
function tidy(node) {
  node.children = (node.children ?? []).flatMap((c) => {
    if (!ourBox(c)) return [c];
    tidy(c);
    if (c.children.length > 1) return [c];
    return c.children.map((k) => { const o = { ...k }; if (c.size) o.size = c.size; else delete o.size; return o; });
  });
}
const tidyArea = (root) => { const a = find(root, AREA)?.node; if (a) tidy(a); };

// Two leaves that share the place one of them had: half each.
function wrapper(root, type, kids, host) {
  const w = { id: freshId(), type, gap: frameOf(root).gap, children: kids };
  if (host.size) w.size = host.size;
  for (const k of kids) delete k.size;
  return w;
}

export function removePin(root, addr) {
  const r = find(root, `pin-${addr}`);
  if (!r?.parent) return root;
  r.parent.children = r.parent.children.filter((c) => c.id !== r.node.id);
  tidyArea(root);
  return root;
}

// Put a pin for addr at a leaf ("main" or "pin-<addr>"): beside it (left/right/top/bottom)
// or in its place (center, pins only). A pin already shown elsewhere moves.
export function placePin(root, leafId, edge, addr) {
  if (leafId === `pin-${addr}`) return root;
  removePin(root, addr);
  const r = find(root, leafId);
  if (!r?.parent) return root;
  const u = unit(addr, frameOf(root));
  const p = r.parent;
  if (edge === "center") {
    if (r.node.size) u.size = r.node.size;
    p.children = p.children.map((c) => (c.id === leafId ? u : c));
    return root;
  }
  const type = edge === "left" || edge === "right" ? "row" : "column";
  const before = edge === "left" || edge === "top";
  if (p.type === type) {
    const i = p.children.findIndex((c) => c.id === leafId);
    p.children.splice(before ? i : i + 1, 0, u);
  } else {
    const wrap = wrapper(root, type, before ? [u, r.node] : [r.node, u], r.node);
    p.children = p.children.map((c) => (c.id === leafId ? wrap : c));
  }
  return root;
}

export function pinnedAddrs(node, out = []) {
  if (!node) return out;
  if (node.id?.startsWith("pin-") && node.type === "column") out.push(node.id.slice(4));
  for (const c of node.children ?? []) pinnedAddrs(c, out);
  return out;
}

// Move a shown leaf ("main" or "pin-<addr>") beside another, or swap the two (center).
export function moveLeaf(root, srcId, targetId, edge) {
  if (srcId === targetId) return root;
  const src = find(root, srcId), dst = find(root, targetId);
  if (!src?.parent || !dst?.parent) return root;
  if (edge === "center") {
    // Each takes the other's place, and that place keeps its size.
    const put = (n, size) => { const c = { ...n }; if (size) c.size = size; else delete c.size; return c; };
    const a = put(src.node, dst.node.size), b = put(dst.node, src.node.size);
    const si = src.parent.children.indexOf(src.node), di = dst.parent.children.indexOf(dst.node);
    src.parent.children[si] = b;
    dst.parent.children[di] = a;
    return root;
  }
  src.parent.children = src.parent.children.filter((c) => c.id !== srcId);
  tidyArea(root);
  const r = find(root, targetId);
  if (!r?.parent) return root;
  const p = r.parent;
  const type = edge === "left" || edge === "right" ? "row" : "column";
  const before = edge === "left" || edge === "top";
  if (p.type === type) {
    const i = p.children.findIndex((c) => c.id === targetId);
    p.children.splice(before ? i : i + 1, 0, src.node);
  } else {
    const wrap = wrapper(root, type, before ? [src.node, r.node] : [r.node, src.node], r.node);
    p.children = p.children.map((c) => (c.id === targetId ? wrap : c));
  }
  return root;
}
