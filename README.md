# Herdr themes

Two layouts for [Herdr](https://herdr.dev) in which your agents have a real job.

| | |
|---|---|
| [![Oil Field](oil-field/preview.png)](oil-field/RECIPE.md) | [![Flying Dutchman](flying-dutchman/preview.png)](flying-dutchman/RECIPE.md) |
| **[Oil Field](oil-field/RECIPE.md)**: a pumpjack pumps while your agent works, and oil flows through a pipe around the conversation. Pick from six countries. | **[Flying Dutchman](flying-dutchman/RECIPE.md)**: your agent takes off when it starts and lands when it's done. Pick from nine countries, each with its own aircraft and airport. |

## Install

Ask your agent: `Add the <oil-field or flying-dutchman> layout from this repo to my Herdr.`

By hand: copy the folder's `layouts/*.json` into `~/.config/herdr-app/layouts/` and its `mods/*` into `~/.config/herdr-app/mods/`, then pick the layout in Settings > Look.

Country per space, time of day, motion and the Claude usage pill can be changed in Settings > Look.

Made and tested on macOS with Herdr 0.1.21.

## What the mods touch

They make no network requests. They run `herdr-app` (to swap the landscape and place split panes), `pmset` (to see whether the Mac is on power, for smoother motion) and `stat`. The usage pill reads Claude Code's local status line and session files in `~/.claude` and stays away when there are none.

Apache License 2.0, see [NOTICE](NOTICE). A fan-made parody: not affiliated with any airline or oil company.
