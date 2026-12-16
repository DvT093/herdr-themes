// How full the memory of each conversation is. Claude Code hands it to its status line, which keeps it in ~/.claude/statusline/<session>.json.
// Read here every 8 seconds for all panes; the headers show it. No file, no number.
import { agents, terminals, home, readTextFile } from "herdr";
import { G } from "./wereld.js";
const lees = (p) => readTextFile(p).then(JSON.parse).catch(() => null);
export async function leesContext() {
  const pid = new Map(terminals().map((t) => [t.address, t.foreground?.pid])), uit = {};
  await Promise.all(agents().map(async (a) => {
    const p = pid.get(a.address);
    if (!Number.isInteger(p) || a.address.includes("/")) return;
    const id = (await lees(`${home()}/.claude/sessions/${p}.json`))?.sessionId;
    const v = typeof id === "string" && id ? (await lees(`${home()}/.claude/statusline/${id}.json`))?.context_window?.used_percentage : null;
    if (typeof v === "number") uit[a.address] = Math.max(0, Math.min(100, Math.round(v)));
  }));
  G.ctx = uit;
}
