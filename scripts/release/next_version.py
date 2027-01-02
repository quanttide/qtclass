#!/usr/bin/env python3
"""qtclass 发布版本号计算：读仓库既有 tag，算出下一个 version / tag / prerelease。

规则：
- tag 形如 <scope>/v<base>[-<stage>.<N>]；scope ∈ lite/provider/studio/site/docs；
  stage ∈ alpha/beta/rc；无后缀为正式版（release）。只认该 scope 且格式合法的 tag。
- base 缺省取该 scope 现有 tag 里 semver 最大的 base；
  显式 --base 大于现有最大 base 视为开新线，只允许 stage=alpha。
- 同一 base 内只升不降（alpha < beta < rc < release）：
  同阶段序号 +1；升阶段从 .1 起；stage=release 要求该 base 已有 rc，版本号为 base 本身。
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys

SCOPES = ("lite", "provider", "studio", "site", "docs")
STAGES = ("alpha", "beta", "rc")
STAGE_ORDER = {"alpha": 0, "beta": 1, "rc": 2, "release": 3}

TAG_RE = re.compile(
    r"^(?P<scope>lite|provider|studio|site|docs)/v(?P<base>\d+\.\d+\.\d+)"
    r"(?:-(?P<stage>alpha|beta|rc)\.(?P<num>\d+))?$"
)


class VersionError(Exception):
    """版本号计算失败（给用户的口径原因）"""


def parse_base(text: str) -> tuple[int, int, int]:
    text = text.strip()
    if text.startswith("v"):
        text = text[1:]
    if not re.fullmatch(r"\d+\.\d+\.\d+", text):
        raise VersionError(f"base 格式不对（应为 x.y.z）：{text!r}")
    a, b, c = (int(x) for x in text.split("."))
    return (a, b, c)


def base_text(base: tuple[int, int, int]) -> str:
    return ".".join(str(x) for x in base)


def parse_tag(tag: str) -> dict | None:
    m = TAG_RE.match(tag.strip())
    if not m:
        return None
    stage = m.group("stage") or "release"
    num = int(m.group("num")) if m.group("num") is not None else 0
    return {
        "tag": tag.strip(),
        "scope": m.group("scope"),
        "base": parse_base(m.group("base")),
        "stage": stage,
        "num": num,
    }


def next_version(existing_tags: list[str], scope: str, stage: str, base: str | None = None) -> dict:
    if scope not in SCOPES:
        raise VersionError(f"scope 不在允许范围（{'/'.join(SCOPES)}）：{scope!r}")
    if stage not in STAGE_ORDER:
        raise VersionError(f"stage 不在允许范围（alpha/beta/rc/release）：{stage!r}")

    parsed = [p for p in (parse_tag(t) for t in existing_tags) if p and p["scope"] == scope]
    max_base = max((p["base"] for p in parsed), default=None)

    requested = parse_base(base) if base else None
    if requested is None:
        if max_base is None:
            raise VersionError(f"{scope} 尚无可用 tag，请显式指定 --base 开新线")
        target_base = max_base
    else:
        if max_base is None or requested > max_base:
            if stage != "alpha":
                raise VersionError(
                    f"{base_text(requested)} 是高于现有最大 base（{base_text(max_base) if max_base else '无'}）的新线，只允许 stage=alpha"
                )
            target_base = requested
        elif requested < max_base:
            raise VersionError(
                f"base {base_text(requested)} 低于该 scope 现有最大 base {base_text(max_base)}，不支持回退"
            )
        else:
            target_base = requested

    bt = base_text(target_base)
    base_tags = [p for p in parsed if p["base"] == target_base]
    existing_tag_names = {p["tag"] for p in base_tags}

    if stage == "release":
        if not any(p["stage"] == "rc" for p in base_tags):
            raise VersionError(f"{bt} 尚无 rc 预发布 tag，不能发正式版")
        tag = f"{scope}/v{bt}"
        if tag in existing_tag_names:
            raise VersionError(f"tag 已存在（重复 tag 冲突）：{tag}")
        return {"version": bt, "tag": tag, "prerelease": False}

    highest_stage = None
    highest_order = -1
    for p in base_tags:
        order = STAGE_ORDER[p["stage"]]
        if order > highest_order:
            highest_order = order
            highest_stage = p["stage"]

    order = STAGE_ORDER[stage]
    if highest_stage is not None and order < highest_order:
        raise VersionError(
            f"{bt} 已到 {highest_stage} 阶段（同 base 内只升不降），不能发 {stage}"
        )

    if highest_stage == stage:
        next_num = max(p["num"] for p in base_tags if p["stage"] == stage) + 1
    else:
        next_num = 1

    version = f"{bt}-{stage}.{next_num}"
    tag = f"{scope}/v{version}"
    if tag in existing_tag_names:
        raise VersionError(f"tag 已存在（重复 tag 冲突）：{tag}")
    return {"version": version, "tag": tag, "prerelease": True}


def git_tags() -> list[str]:
    out = subprocess.check_output(["git", "tag", "--list"], text=True)
    return [line.strip() for line in out.splitlines() if line.strip()]


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="计算下一个 qtclass 发布版本号")
    ap.add_argument("--scope", required=True, choices=SCOPES)
    ap.add_argument("--stage", required=True, choices=("alpha", "beta", "rc", "release"))
    ap.add_argument("--base", default=None, help="目标 base（如 0.7.4）；缺省取该 scope 最大 base")
    ap.add_argument("--tags", default=None, help="逗号分隔的既有 tag（测试用；缺省读 git tag）")
    args = ap.parse_args(argv)

    tags = [t.strip() for t in args.tags.split(",") if t.strip()] if args.tags is not None else git_tags()
    try:
        result = next_version(tags, args.scope, args.stage, args.base)
    except VersionError as err:
        print(f"error: {err}", file=sys.stderr)
        return 1
    print(json.dumps(result, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
