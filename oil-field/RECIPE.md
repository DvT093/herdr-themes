# Oil Field

Your agents pump oil. While one works, the pumpjack pumps, and dark oil flows up the well and through a steel pipe around its conversation. An empty pipe means nobody is working there; a burning flare means your agent needs you. Six countries, each with its own landscape: pumpjacks in Brunei, Texas, Oman and Nigeria, offshore platforms in the Netherlands and Russia. Day turns to evening and night with the clock.

![Oil Field](preview.png)

## What you see

- **Background:** one still landscape per country and time of day: day, evening from 17:00, night from 21:00 to 07:00, or fixed in the options.
- **Rail, 60 px:** a sea shell with a derrick for ribs, on yellow (`#F5B921`), for all agents, then one white storage tank per space with its emoji, its number of tabs and its status.
- **List, 240 px:** agents grouped as Needs you, Done, Working and Idle, or the tabs of one space, on frosted glass.
- **Scene, 230 px, under the list:** a pumpjack (Brunei, Texas, Oman, Nigeria) or an offshore platform (Netherlands, Russia), and a flag.
- **Panes:** `#1d1b18` at 94%, a 54 px header with the title, a pressure gauge and a red valve, and a 14 px pipe left, top and right.
- **Bottom right:** a pill with Claude usage, only with the status line script from this repo.
- **Type:** Jost for the interface. The terminal keeps your own font.

## How it behaves

| Status | Pump | Pipe | Elsewhere |
|---|---|---|---|
| Working | pumps | full, waves of oil move | small pump in the list |
| Needs you | still, flare burns | full, still | flame |
| Done | still | full, still | oil drop |
| Idle | still | empty glass | nothing |

- The scene follows the conversation that has the keyboard. Each pane's pipe follows its own conversation.
- Click the flag to pick the country for this space, or for all of them when Country per space is off. Without a pick, countries go by the order of the spaces.
- Click the emoji of the active space to change it.
- Drag a tab from the list, or a pane header, next to another pane to split.
- With more spaces than fit, the rail scrolls and keeps the active space in view.
- The sidebar folds to the rail. A small pump or platform stays, with the same pipe.
- **The pressure gauge shows how full the context is.** Hover for "Context filled 42%". It needs the status line script from this repo (`claude-status-line/herdr-feed.sh`, see the README); without it the gauge shows the status instead.
- The pump runs at 20 frames per second on power and 12 on battery. Nothing moves when nothing works.

**Options in Settings > Look:**

| Option | Choices |
|---|---|
| Country per space | on (default): every space has its own country; off: one country for all, and the flag picks it everywhere |
| Time of day | Auto (default, follows the clock), Day, Evening, Night |
| Motion | Auto (default: 20 frames per second on power, 12 on battery), Smooth (always 20), Saver (6), Off |
| Claude usage | on (default) or off |

## Built from

- **Tree:** root row > `sidebar` (column: `brand`, `side-body` with `rail` and `lists`, `held`) and `work` (column: `work-body`, `status-row`). `split-area` holds the panes; each pane is a row of pipe, conversation, pipe.
- **Mods:** `oil-rail`, `oil-tabs`, `oil-agents`, `oil-titlebar`, `oil-header`, `oil-panes` (split panes), `oil-emoji`, `oil-usage`, and `oil-scenery` with roles `held` (scene), `pijp` (pipe, props `kant` l or r and `leaf`) and `leeg` (empty).
- **Shipped mods used:** `files`, `changes`, `menu`, `new-menu`, and icons from `workspace-chrome` and `pane`.
- **Options:** `options` at the root of the layout; the mods read them with `layoutOptions()`.
- **Programs:** `herdr-app do layout.set` (landscape, splits), `pmset -g batt` (power), `stat` (usage files).
- **Art:** the pump is one sheet of 60 positions, the flame one of 12. Waves are strips that shift along the pipe. All in `oil-scenery/beeld`.

## Watch out

- Never use an animated image or `.loop()` here. While one is in view, Herdr redraws the whole window at full speed: 38% CPU against 12% with everything still, measured on one Mac. A timer that shows the next position, shared by pump and oil, costs about 22% at 12 frames per second.
- Thin, very long images get rounded to whole pixels and shrink in length. The wave strips are therefore taller than needed.
- A click event has no position; the country menu remembers it from the mouse press.
- `layout.set` goes through `herdr-app` because `run()` refuses deeply nested arguments.
- Only the bottom-left pane connects to the pump. Other pipes come up from the ground.
- Light and dark follow the clock, not the system appearance.
- The power check is for macOS. Elsewhere it stays at 12 frames per second. Not tested on Windows or Linux.

## Done when

- A working agent makes the pump move and the oil flow; an idle one leaves an empty pipe.
- With two panes, one working and one idle, only one pipe is full.
- A waiting agent lights the flare.
- The flag opens a menu right above it, and a pick changes the landscape.
- `herdr-app check` passes for every mod.
