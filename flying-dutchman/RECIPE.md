# Flying Dutchman

Your agents are an airline. Give one work and it takes off: the runway rushes by, the nose comes up, and it floats above drifting clouds until the job is done. Then it lands, with a puff of smoke from the tires. **Dutch by name, international by fleet:** nine airlines from nine countries, each with its own aircraft and airport. Fly HERDR AIRWAYS from the green hills, Herdrhansa from the Alps, Herdrates from the desert or HERDR AIR LINES past Mount Fuji. Every space gets its own country, and a click on the flag picks another.

![Flying Dutchman](preview.png)

## What you see

- **Background:** the airport of the space's country, or the sky above the clouds while the open conversation works. Tulip fields, hills, the Alps, desert skylines, Mount Fuji with blossom, a tropical city, onion domes in the snow, or a mosque with a golden dome. Day, evening from 17:00, night from 21:00 to 07:00, or fixed in the options.
- **Rail, 60 px:** a sweeping radar for all agents, then one tail fin per space in its country's colors, with its number of tabs and its status. The picked one is white with an arrow to the list.
- **List, 240 px:** agents grouped as Needs you, Done, Working and Idle, or the tabs of one space, on frosted glass.
- **Scene, 230 px, under the list:** the aircraft, and a flag.
- **Panes:** `#14202a` at 94% in a frame with round corners, with a 62 px header: the title on a white tail fin and a small aircraft above a runway. The pane you work in has a 2 px line around it in the color of its airline.
- **Bottom right:** a pill with Claude usage, only with the status line script from this repo.
- **Type:** B612, the typeface Airbus commissioned for cockpit screens. The terminal keeps your own font.

## How it behaves

| Status | Aircraft | Elsewhere |
|---|---|---|
| Working | takes off, then floats above drifting clouds | small aircraft in the list |
| Needs you | in the air | orange call button |
| Done | lands | a canal house (Netherlands) or a suitcase |
| Idle | on the runway | nothing |

- **Take-off, 4.6 seconds:** the runway rushes by, the nose comes up, the wheels leave the ground and fold in, clouds come past. **Landing** is the way back, with a puff of smoke from the tires. Only when a conversation changes status, not when you switch to another one.
- The scene follows the conversation that has the keyboard. Each pane header uses the colors of its own space.
- Click the flag to pick the country for this space, or for all of them when Country per space is off. Without a pick, countries go by the order of the spaces.
- Click the emoji of the active space to change it.
- **A fuel gauge at the right of the header shows how full the context is: the fuller the context, the emptier the tank.** Hover for "Context filled 42%". It needs the status line script from this repo (`claude-status-line/herdr-feed.sh`, see the README); without it there is no gauge.
- Runway numbers follow the number of panes: 06 for one, then 01L, 01C and 01R.
- Drag a tab from the list, or a pane header, next to another pane to split.
- With more spaces than fit, the rail scrolls and keeps the active space in view.
- The sidebar folds to the rail.

**Options in Settings > Look:**

| Option | Choices |
|---|---|
| Country per space | on (default): every space has its own country; off: one country for all, and the flag picks it everywhere |
| Space emoji | off (default) or on, to show the emoji of a space on its tail fin |
| Time of day | Auto (default, follows the clock), Day, Evening, Night |
| Motion | Auto (default: 20 frames per second on power, 12 on battery), Smooth (always 20), Saver (6), Off |
| Claude usage | on (default) or off |

## Built from

- **Tree:** root row > `sidebar` (column: `brand`, `side-body` with `rail` and `lists`, `held`) and `work` (column: `work-body`, `status-row`). `split-area` holds the panes; each pane is a row of frame, conversation, frame, with the bottom of the frame under it.
- **Mods:** `dutchman-rail`, `dutchman-tabs`, `dutchman-agents`, `dutchman-titlebar`, `dutchman-header`, `dutchman-panes` (split panes), `dutchman-emoji`, `dutchman-usage`, and `dutchman-scenery` with roles `held` (scene), `kader` (frame, props `kant` l, r or o and `leaf`) and `leeg` (empty).
- **Shipped mods used:** `files`, `changes`, `menu`, `new-menu`, and icons from `workspace-chrome` and `pane`.
- **Options:** `options` at the root of the layout; the mods read them with `layoutOptions()`.
- **Programs:** `herdr-app do layout.set` (landscape, splits), `pmset -g batt` (power, for the radar), `stat` (usage files).
- **Art:** one aircraft drawing painted in nine liveries, redrawn from photos, with Herdr names in lettering that resembles the real thing. The lettering is part of the images; no extra fonts are needed. The radar is a still dial with the beam on top, one sheet of 120 positions.

## Watch out

- A sheet that shifts per step trembles when its cells don't land on whole pixels. Cells of 50 px do at any zoom; the dial itself never moves.
- Herdr doesn't round a pane over a transparent background. The round corners come from three blocks around the pane (left, right, bottom) that each show their part of one rounded box.
- Never use an animated image or `.loop()` here. While one is in view, Herdr redraws the whole window at full speed. Motion takes 20 steps per second on power and 12 on battery, 30 during a take-off or landing, and pauses when the window is covered.
- Herdr can't rotate an image, so every nose angle is drawn beforehand: one sheet per country, 10 angles with 3 gear positions. The photo behind the window can't move either: the runway and the clouds that move are strips in the scene and under the panes, and the photo is swapped halfway.
- A redraw runs the whole script of the view that asks for it. The radar is a nested view of its own (`cx.new`): inside the rail it made Herdr use 33% CPU, on its own 16%, measured on one Mac.
- Load the sheets and the next photo ahead of time (`klaar`), or the first flight shows an empty frame.
- A click event has no position; the country menu remembers it from the mouse press.
- `layout.set` goes through `herdr-app` because `run()` refuses deeply nested arguments.
- Light and dark follow the clock, not the system appearance.
- Tested on macOS only.

## Done when

- Giving an idle agent work lifts the aircraft and swaps the airport for the sky.
- A waiting agent shows the orange call button in the list, the rail and the pane header.
- The flag opens a menu right above it, and a pick changes tail, title, aircraft and airport.
- `herdr-app check` passes for every mod.
