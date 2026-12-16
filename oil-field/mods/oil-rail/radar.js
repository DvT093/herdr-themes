// The radar: a still dial with the beam in one of 120 positions, a full turn in 6 seconds.
// A view of its own, because a step redraws the script of the view it lives in: inside the rail that cost three times as much.
// Cells of 50 px land on whole pixels at any zoom, so nothing trembles.
import { View, div, image } from "gpui-kit";
import { window } from "herdr";
import { B, stil, wacht } from "./wereld.js";
export class Radar extends View {
  init(_p, cx) {
    const sweep = (cx) => { const on = !stil() && window()?.visible !== false; if (on) cx.notify(); cx.timer.after(on ? wacht() : 500, sweep); };
    cx.timer.after(400, sweep);
  }
  render() {
    const i = stil() ? 10 : Math.floor(Date.now() / 50) % 120;
    return div().relative().size(44).overflow_hidden().child(image(B + "radar.png").absolute().left(0).top(0).size(44))
      .child(div().absolute().left(-3).top(-3).size(50).overflow_hidden().child(image(B + "straal.png").absolute().left(-(i % 12) * 50).top(-Math.floor(i / 12) * 50).w(600).h(500)));
  }
}
