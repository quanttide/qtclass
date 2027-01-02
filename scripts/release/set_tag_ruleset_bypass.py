#!/usr/bin/env python3
"""给 qtclass 的 tag 保护 ruleset 加发布 App 的 bypass 放行（保留现有规则）。

用法：
  scripts/release/set_tag_ruleset_bypass.py <app-slug|app-id>
例：
  scripts/release/set_tag_ruleset_bypass.py qt-release-bot

需要本机 gh 已登录并有仓库 ruleset 管理权限；App 尚未建好时不要运行。
"""
from __future__ import annotations

import json
import subprocess
import sys

REPO = "quanttide/qtclass"
RULESET_ID = "31097216"


def gh_api(args: list[str], payload: dict | None = None) -> str:
    cmd = ["gh", "api", *args]
    body = None
    if payload is not None:
        cmd += ["--input", "-"]
        body = json.dumps(payload)
    proc = subprocess.run(cmd, input=body, text=True, capture_output=True)
    if proc.returncode != 0:
        raise SystemExit(f"gh api 失败：{proc.stderr.strip() or proc.stdout.strip()}")
    return proc.stdout


def resolve_app_id(arg: str) -> int:
    arg = arg.strip()
    if arg.isdigit():
        return int(arg)
    slug = arg[:-5] if arg.endswith("[bot]") else arg
    out = gh_api([f"/apps/{slug}"])
    data = json.loads(out)
    app_id = data.get("id")
    if not isinstance(app_id, int):
        raise SystemExit(f"无法从 /apps/{slug} 取得 app id：{out[:200]}")
    return app_id


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print(__doc__.strip(), file=sys.stderr)
        return 2
    app_id = resolve_app_id(argv[1])
    ruleset = json.loads(gh_api([f"repos/{REPO}/rulesets/{RULESET_ID}"]))
    body = {
        "name": ruleset["name"],
        "target": ruleset["target"],
        "enforcement": ruleset["enforcement"],
        "conditions": ruleset.get("conditions"),
        "rules": ruleset.get("rules"),
        "bypass_actors": [
            a for a in ruleset.get("bypass_actors", [])
            if not (a.get("actor_type") == "Integration" and a.get("actor_id") == app_id)
        ] + [{"actor_id": app_id, "actor_type": "Integration", "bypass_mode": "always"}],
    }
    result = json.loads(gh_api(["-X", "PUT", f"repos/{REPO}/rulesets/{RULESET_ID}"], body))
    print(json.dumps({
        "id": result.get("id"),
        "name": result.get("name"),
        "enforcement": result.get("enforcement"),
        "bypass_actors": result.get("bypass_actors"),
    }, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
