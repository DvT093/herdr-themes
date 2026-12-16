# Herdr themes: Flying Dutchman, Oil Field and Agent Rail

Three layouts for [Herdr](https://herdr.dev). In two of them your agents have a real job. The third stays out of your way.

## ✈️ Flying Dutchman

**Give an agent work and it takes off. When it's done, it lands.** Dutch by name, but the fleet is not: nine airlines from nine countries, each with its own aircraft and its own airport.

![An agent takes off and lands](docs/take-off.gif)

Every space flies for its own country. Click the flag to pick another one.

![Nine airlines: HERDR, HERDR AIRWAYS, Herdrhansa, Herdrates, HERDAR, HERDR AIR LINES, SINGAHERDR AIRLINES, HERDRFLOT and ROYAL HERDR](docs/airlines.jpg)

| By day | By night |
|---|---|
| ![Flying Dutchman by day](flying-dutchman/preview.png) | ![Flying Dutchman by night](docs/flying-dutchman-night.jpg) |

[How it looks, behaves and is built](flying-dutchman/RECIPE.md)

## 🛢️ Oil Field

**While your agent works, the pumpjack pumps and oil flows through a pipe around the conversation.** An empty pipe means nobody is working. A burning flare means your agent needs you.

![The pumpjack pumps while an agent works](docs/pumping.gif)

Six countries: pumpjacks in Brunei, Texas, Oman and Nigeria, offshore platforms in the Netherlands and Russia.

![Six oil fields](docs/oil-fields.jpg)

| By day | In the evening |
|---|---|
| ![Oil Field by day](oil-field/preview.png) | ![Oil Field in the evening](docs/oil-field-evening.jpg) |

[How it looks, behaves and is built](oil-field/RECIPE.md)

## 👁️ Agent Rail

**All your spaces as emoji in one slim rail, and an eye that watches your agents.** It turns red when one of them needs you. Calm, plain, in light and dark. The other two are built on it.

| Dark | Light |
|---|---|
| ![Agent Rail, dark](agent-rail/preview.png) | ![Agent Rail, light](docs/agent-rail-light.png) |

[How it looks, behaves and is built](agent-rail/RECIPE.md)

## Install

Ask your agent:

> Add the flying-dutchman layout from github.com/DvT093/herdr-themes to my Herdr.

Use `oil-field` or `agent-rail` for the others. By hand: copy the folder's `layouts/*.json` into `~/.config/herdr-app/layouts/` and its `mods/*` into `~/.config/herdr-app/mods/`. Then pick it in Settings > Look.

Flying Dutchman and Oil Field have options there: one country per space or one for all, time of day, motion and Claude usage.

### One extra step for the context gauge and Claude usage

Claude Code only gives these numbers to its status line. **Without this step there is no context gauge in Flying Dutchman and no Claude usage, and the gauge in Oil Field only shows whether Claude works.** Everything else works without it.

1. Copy [`claude-status-line/herdr-feed.sh`](claude-status-line/herdr-feed.sh) to `~/.claude/herdr-feed.sh`.
2. Add this to `~/.claude/settings.json`:

```json
"statusLine": { "type": "command", "command": "sh ~/.claude/herdr-feed.sh" }
```

Already have a status line? Put its command behind it and it keeps working: `sh ~/.claude/herdr-feed.sh <your command>`.

Or ask your agent:

> Set up claude-status-line/herdr-feed.sh from github.com/DvT093/herdr-themes as my Claude Code status line, and keep the one I have.

The numbers appear after Claude's next answer. They cover Claude Code only, not other agents.

Made and tested on macOS with Herdr 0.1.21.

## What the mods touch

They make no network requests. They run `herdr-app` (to swap the landscape and place split panes), `pmset` (to see whether the Mac is on power, for smoother motion) and `stat`. The context gauge and Claude usage read `~/.claude/sessions`, which Claude Code writes, and `~/.claude/statusline`, which the script above writes.

## License

Apache License 2.0, see [NOTICE](NOTICE). A fan-made parody: not affiliated with any airline or oil company.
