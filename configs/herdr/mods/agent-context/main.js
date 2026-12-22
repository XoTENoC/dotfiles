// Every agent with what Herdr knows (status, where, branch) plus, for Claude Code,
// its session name, model and how full its context window is (from ctx.py).

import { View, div, image, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { agents, panes, run, theme, exec, appHome, checking, window } from "herdr";

// shortcut: assumes a 200k window and switches to 1M once a session passes it; read the real
// limit from Claude if it ever records one in the transcript.
const windowOf = (ctx) => (ctx > 200000 ? 1000000 : 200000);
const POLL_MS = 5000;

const k = (n) => (n >= 1000000 ? `${(n / 1000000).toFixed(1)}M` : `${Math.round(n / 1000)}k`);
const model = (m) => (m ?? "").replace(/^claude-/, "").replace(/-(\d+)-(\d+)$/, " $1.$2").replace(/-/g, " ");

function ago(ms) {
  const m = Math.floor(ms / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}

function icon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

export default class AgentContext extends View {
  init(_props, cx) {
    this.ctx = {};
    if (checking()) return;
    this.refresh(cx);
    cx.timer.every(POLL_MS, (cx) => {
      if (window()?.visible === false) return;
      this.refresh(cx);
    });
  }

  refresh(cx) {
    if (this.busy) return;
    this.busy = true;
    cx.spawn(async (cx) => {
      try {
        const r = await exec("python3", [`${appHome()}/mods/agent-context/ctx.py`], { timeout: 15000 });
        this.ctx = JSON.parse(r.stdout || "{}");
        this.error = null;
      } catch (e) {
        this.error = String(e?.message ?? e);
      } finally {
        this.busy = false;
      }
      cx.notify();
    });
  }

  card(t, a, branch, now) {
    const c = this.ctx[a.address];
    const statusColor = t[a.status] ?? t.dim;
    const limit = c?.ctx ? windowOf(c.ctx) : 0;
    const pct = limit ? Math.min(100, Math.round((c.ctx / limit) * 100)) : 0;
    const barColor = pct >= 85 ? t.ansi9 : pct >= 65 ? t.ansi11 : t.accent;
    const sub = [a.space_name, /^\d+$/.test(a.tab_name) ? null : a.tab_name, branch].filter(Boolean).join(" · ");

    return v_flex()
      .id(`ac-${a.address}`)
      .flex_none()
      .px(10)
      .py(8)
      .gap(5)
      .rounded(10)
      .border(1)
      .border_color(a.focused ? t.input : t.border)
      .when(a.focused, (el) => el.bg(t.selected))
      .cursor_pointer()
      .hover((s) => s.bg(t.hover))
      .on_click(() => run("pane.focus", { pane: a.pane }))
      .child(
        h_flex().gap(8).items_center()
          .child(icon(a.program, 14, t.foreground) ?? div().w(14))
          .child(div().flex_1().min_w(0).truncate().text_color(t.foreground).child(c?.name || a.title || a.program?.name || a.address))
          .child(div().flex_none().size(7).rounded(4).bg(statusColor))
          .child(div().flex_none().text_size(11).text_color(t.dim).child(a.since ? ago(now - a.since) : "")),
      )
      .when(Boolean(sub), (el) => el.child(div().truncate().text_size(11).text_color(t.dim).child(sub)))
      .when(Boolean(c?.ctx), (el) =>
        el
          .child(div().h(4).w_full().rounded(2).bg(t.raised).child(div().h(4).w(`${pct}%`).rounded(2).bg(barColor)))
          .child(
            h_flex().justify_between().text_size(11).text_color(t.muted)
              .child(div().child(`${k(c.ctx)} / ${k(limit)} · ${pct}%`))
              .child(div().text_color(t.dim).child(model(c.model))),
          ),
      );
  }

  render() {
    const t = theme();
    const list = agents();
    const branches = new Map(panes().map((p) => [p.pane, p.branch]));
    const now = Date.now();
    return v_flex()
      .size_full()
      .min_h(0)
      .text_size(12.8)
      .child(
        h_flex().px(16).h(41).pt(14).pb(5).flex_none().items_center().justify_between()
          .child(div().text_size(12).font_semibold().text_color(t.muted).child("Agent context"))
          .child(
            div().id("ac-refresh").text_size(11).text_color(t.dim).cursor_pointer()
              .hover((s) => s.text_color(t.foreground))
              .on_click((_e, cx) => this.refresh(cx))
              .child(String(list.length)),
          ),
      )
      .when(Boolean(this.error), (el) => el.child(div().px(16).pb(6).text_size(11).text_color(t.ansi9).child(`Context unavailable: ${this.error}`)))
      .when(list.length === 0, (el) => el.child(div().px(16).text_size(12).text_color(t.dim).child("No agents running.")))
      .child(
        v_flex().id("ac-list").flex_1().min_h(0).px(8).pb(8).gap(6).overflow_y_scroll()
          .children(list.map((a) => this.card(t, a, branches.get(a.pane), now))),
      );
  }
}
