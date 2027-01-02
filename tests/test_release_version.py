"""发布版本号计算（scripts/release/next_version.py）的单元测试。"""

from __future__ import annotations

import importlib.util
import json
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "release" / "next_version.py"

spec = importlib.util.spec_from_file_location("next_version", SCRIPT)
nv = importlib.util.module_from_spec(spec)
assert spec.loader is not None
spec.loader.exec_module(nv)


def tags_lite(*names: str) -> list[str]:
    return [f"lite/v{n}" for n in names]


def test_同阶段序号递增():
    out = nv.next_version(tags_lite("0.7.4-alpha.1", "0.7.4-alpha.2", "0.7.4-alpha.9"), "lite", "alpha")
    assert out == {"version": "0.7.4-alpha.10", "tag": "lite/v0.7.4-alpha.10", "prerelease": True}


def test_升阶段重置为一():
    out = nv.next_version(tags_lite("0.7.4-alpha.1", "0.7.4-alpha.2", "0.7.4-beta.3"), "lite", "rc")
    assert out["version"] == "0.7.4-rc.1"
    assert out["tag"] == "lite/v0.7.4-rc.1"
    out2 = nv.next_version(tags_lite("0.7.4-alpha.7"), "lite", "beta")
    assert out2["version"] == "0.7.4-beta.1"


def test_只升不降拒绝():
    existing = tags_lite("0.7.4-alpha.1", "0.7.4-beta.1", "0.7.4-rc.1")
    with pytest.raises(nv.VersionError, match="只升不降"):
        nv.next_version(existing, "lite", "beta")
    with pytest.raises(nv.VersionError, match="只升不降"):
        nv.next_version(existing, "lite", "alpha")
    released = existing + tags_lite("0.7.4")
    with pytest.raises(nv.VersionError, match="只升不降"):
        nv.next_version(released, "lite", "rc")


def test_新base只允许alpha():
    existing = tags_lite("0.7.4-rc.1")
    out = nv.next_version(existing, "lite", "alpha", "0.8.0")
    assert out["version"] == "0.8.0-alpha.1"
    for stage in ("beta", "rc", "release"):
        with pytest.raises(nv.VersionError, match="只允许 stage=alpha"):
            nv.next_version(existing, "lite", stage, "0.8.0")
    with pytest.raises(nv.VersionError, match="不支持回退"):
        nv.next_version(existing, "lite", "alpha", "0.7.3")


def test_release需要rc且给正式版号():
    existing = tags_lite("0.7.4-alpha.1", "0.7.4-beta.1")
    with pytest.raises(nv.VersionError, match="尚无 rc"):
        nv.next_version(existing, "lite", "release")
    out = nv.next_version(existing + tags_lite("0.7.4-rc.1"), "lite", "release")
    assert out == {"version": "0.7.4", "tag": "lite/v0.7.4", "prerelease": False}


def test_乱序与字符串序陷阱():
    existing = tags_lite("0.9.0-alpha.2", "0.10.0-alpha.9", "0.10.0-alpha.10", "0.2.0-alpha.1")
    out = nv.next_version(existing, "lite", "alpha")
    assert out["version"] == "0.10.0-alpha.11"
    # 升新阶段看的是最大 base 0.10.0 的既有阶段
    out2 = nv.next_version(existing + tags_lite("0.10.0-beta.1"), "lite", "rc")
    assert out2["version"] == "0.10.0-rc.1"


def test_忽略非scope与不合格式旧tag():
    existing = [
        "v0.9.9",
        "other/v9.9.9",
        "lite/v0.8.0-alpha",
        "lite/v0.8.0-gamma.1",
        "lite/0.8.0-alpha.1",
        "lite/v0.7.4-alpha.1",
        "site/v0.9.0-beta.1",
    ]
    out = nv.next_version(existing, "lite", "alpha")
    assert out["version"] == "0.7.4-alpha.2"


def test_重复tag冲突拒绝():
    existing = tags_lite("0.7.4-alpha.1", "0.7.4-beta.1", "0.7.4-rc.1", "0.7.4")
    with pytest.raises(nv.VersionError, match="重复 tag 冲突|只升不降|已存在"):
        nv.next_version(existing, "lite", "release")
    with pytest.raises(nv.VersionError, match="重复 tag 冲突"):
        nv.next_version(tags_lite("0.7.4-rc.1", "0.7.4"), "lite", "release")


def test_cli输出json():
    proc = subprocess.run(
        [
            sys.executable,
            str(SCRIPT),
            "--scope",
            "site",
            "--stage",
            "alpha",
            "--tags",
            "site/v0.2.2-alpha.1,site/v0.2.1",
        ],
        capture_output=True,
        text=True,
    )
    assert proc.returncode == 0, proc.stderr
    assert json.loads(proc.stdout) == {
        "version": "0.2.2-alpha.2",
        "tag": "site/v0.2.2-alpha.2",
        "prerelease": True,
    }

    proc2 = subprocess.run(
        [sys.executable, str(SCRIPT), "--scope", "lite", "--stage", "beta", "--tags", "lite/v0.7.4-rc.1"],
        capture_output=True,
        text=True,
    )
    assert proc2.returncode == 1
    assert "只升不降" in proc2.stderr
