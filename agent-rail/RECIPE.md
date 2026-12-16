# Agent Rail

All your spaces as emoji in one slim rail, with an eye on top that watches your agents. It follows your pointer, and turns red when an agent needs you. Click the eye for every agent, sorted by who needs you first, or click an emoji for the tabs of that space. Calm and plain, in light and dark. Fold the sidebar and only the rail stays.

![Agent Rail](preview.png)

## What you see

- **Rail, 60 px:** the eye for all agents, then one emoji per space with its number of tabs and a red dot when an agent there needs you. Spaces without an emoji show an icon.
- **List, 240 px:** agents grouped as Needs you, Done, Working and Idle, or the tabs of the picked space. Under it a foldable Claude section.
- **Panes:** rounded, 8 px apart, a 30 px header with the tab's name, the program and the folder. The one you work in has an accent border.
- **Bottom:** Settings and Add machine, Herdr's status bar, and Claude limits on the right.
- **Look:** `paper` in light, `atom-one-dark` in dark.

## How it behaves

- **Eye:** red when an agent needs you. It follows the pointer and goes back to the middle when the pointer rests. Click it for all agents.
- **Emoji:** click to open that space's tabs. Click the emoji of the active space to change it; the picker searches in English and Dutch and suggests by name. Drag to reorder.
- **Status in the list:** a spinner for working, a red mark for needs you, a ring for idle. Pin an agent to keep it on top, or group the list by space.
- **More spaces than fit:** the rail scrolls and keeps the active space in view.
- **Split panes:** drag a tab from the list, or a pane header, next to another pane. A pinned tab stays when you switch. The cross closes the view, not the conversation.
- **Fold:** the button above the eye folds the sidebar to the rail. Lists then fly out from the rail.

## Built from

- **Tree:** root row > `sidebar` (column: `brand`, `side-body` with `rail` and `lists`, `sidebar-footer`) and `work` (column: `tabs` hidden, `work-body`, `status-row`). `split-area` holds the panes.
- **Mods:** `agentrail-rail`, `agentrail-tabs`, `agentrail-agents`, `agentrail-titlebar`, `agentrail-header`, `agentrail-panes` (split panes), `agentrail-emoji`, `agentrail-usage` and `agentrail-tabbar` (a tab bar, hidden until you show the `tabs` block).
- **Shipped mods used:** `files`, `changes`, `menu`, `new-menu`, `workspace-status`, and icons from `workspace-chrome` and `pane`.
- **Programs:** `herdr-app do layout.set` (splits) and `stat` (usage files).

## Watch out

- The arrangement of split panes is shared with every layout that uses the same split mods, under `pins.tree` in `shared.json`.
- Claude usage needs the status line script from this repo (`claude-status-line/herdr-feed.sh`, see the README). Without it the section stays empty.
- Emoji are kept per space under `space.emoji` in `shared.json`, so they are the same in Oil Field and Flying Dutchman.
- Tested on macOS only.

## Done when

- A waiting agent turns the eye red and puts a red dot on its space.
- Picking an emoji changes it in the rail and in the agents list at once.
- With ten spaces the rail scrolls, and the active one is in view.
- `herdr-app check` passes for every mod.
