#!/usr/bin/env python3
"""Prints {terminal: {name, model, ctx, status}} for the live Claude Code sessions on this machine.

Claude writes ~/.claude/sessions/<pid>.json per running session; each process carries
HC_TERMINAL_ID (the herdr-core terminal) in its environment; the transcript's last
assistant usage says how full the context window is.
"""
import glob, json, os, re, subprocess, sys

HOME = os.path.expanduser("~/.claude")
TAIL = 512 * 1024  # transcripts reach MBs: only the end holds the latest usage


def terminal_of(pid):
    try:
        env = subprocess.run(["ps", "-E", "-ww", "-o", "command=", "-p", str(pid)],
                             capture_output=True, text=True, timeout=5).stdout
    except Exception:
        return None
    m = re.search(r"\bHC_TERMINAL_ID=(\S+)", env)
    return m.group(1) if m else None


def last_usage(path):
    try:
        with open(path, "rb") as f:
            f.seek(0, 2)
            f.seek(max(0, f.tell() - TAIL))
            lines = f.read().decode("utf-8", "replace").splitlines()
    except OSError:
        return None
    for line in reversed(lines):
        if '"usage"' not in line:
            continue
        try:
            d = json.loads(line)
        except ValueError:
            continue  # the first line of the tail is usually cut
        if d.get("type") != "assistant" or d.get("isSidechain"):
            continue
        u = (d.get("message") or {}).get("usage") or {}
        ctx = sum(u.get(k) or 0 for k in ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens"))
        if ctx:
            return {"ctx": ctx, "model": d["message"].get("model")}
    return None


def main():
    out = {}
    for f in glob.glob(f"{HOME}/sessions/*.json"):
        try:
            s = json.load(open(f))
            pid = int(s["pid"])
            os.kill(pid, 0)  # stale files outlive their process
        except Exception:
            continue
        term = terminal_of(pid)
        if not term:
            continue
        sid, cwd = s.get("sessionId", ""), s.get("cwd", "")
        path = f"{HOME}/projects/{re.sub(r'[^A-Za-z0-9]', '-', cwd)}/{sid}.jsonl"
        if not os.path.exists(path):
            path = next(iter(glob.glob(f"{HOME}/projects/*/{sid}.jsonl")), path)
        info = {"name": s.get("name"), "status": s.get("status"), "updated": s.get("updatedAt")}
        info.update(last_usage(path) or {})
        # Two session files can name one terminal after /clear; keep the newest.
        if term not in out or (info["updated"] or 0) > (out[term]["updated"] or 0):
            out[term] = info
    json.dump(out, sys.stdout)


if __name__ == "__main__":
    main()
