// A macOS-style overlay scrollbar: a thin rounded thumb that shows while the list scrolls and fades out after it stops.
// Usage: init → this.bar = overlayScroll(handle, cx); render → wrapper.relative().child(list.on_scroll_wheel(this.bar.wheel)).child(this.bar.thumb())
import { div } from "gpui-kit";

const SHOW_MS = 900, FADE_MS = 350;

export function overlayScroll(handle, cx) {
  let at = 0, hover = false;
  // Repaint while the thumb is visible or fading (the scroll offset settles after inertia too).
  cx.timer.every(50, (cx) => { if (at && Date.now() - at < SHOW_MS + FADE_MS + 100) cx.notify(); });
  return {
    wheel: (_e, cx) => { at = Date.now(); cx.notify(); },
    hover: (on, cx) => { hover = on; if (on) at = Date.now(); cx.notify(); },
    // Soft edges: the list fades into `color` at the top when scrolled down and
    // at the bottom while more is below. Painted over the list, so give it the
    // color the list sits on.
    fades(color, size = 16) {
      let vp, cs, off;
      try { vp = handle.viewport_size(); cs = handle.content_size(); off = Math.abs(handle.offset().y); } catch { return []; }
      if (!vp || !cs || cs.height <= vp.height + 1) return [];
      // Over glass (a translucent fill) the bands would only darken the glass: no fades there.
      if (color.length === 9 && !/ff$/i.test(color)) return [];
      // No gradient fill for elements: stack 1px bands of rising alpha (smoothstep),
      // pressed to the list's edge so zoom rounding leaves any gap on the clear side.
      const rgb = color.slice(0, 7), n = size;
      const ease = (x) => x * x * (3 - 2 * x);
      const band = (k) => div().h(1).flex_none().bg(rgb + Math.round(255 * ease((k + 1) / n)).toString(16).padStart(2, "0"));
      const edge = (top) => {
        const bands = Array.from({ length: n }, (_, k) => band(k));
        return div().absolute().left(0).right(0).h(n).flex().flex_col().when(top, el => el.top(0).justify_start()).when(!top, el => el.bottom(0).justify_end())
          .children(top ? bands.reverse() : bands);
      };
      const out = [];
      if (off > 1) out.push(edge(true));
      if (off < cs.height - vp.height - 1) out.push(edge(false));
      return out;
    },
    thumb() {
      const age = Date.now() - at;
      if (!at || age > SHOW_MS + FADE_MS) return div();
      let vp, cs, off;
      try { vp = handle.viewport_size(); cs = handle.content_size(); off = Math.abs(handle.offset().y); } catch { return div(); }
      if (!vp || !cs || cs.height <= vp.height + 1) return div();
      const h = Math.max(28, (vp.height * vp.height) / cs.height);
      const top = ((vp.height - h) * Math.min(off, cs.height - vp.height)) / (cs.height - vp.height);
      const fade = age <= SHOW_MS ? 1 : Math.max(0, 1 - (age - SHOW_MS) / FADE_MS);
      return div().absolute().right(3).top(top + 2).w(hover ? 8 : 6).h(Math.max(20, h - 4)).rounded(4)
        .bg("#ffffff59").opacity(fade);
    },
  };
}
