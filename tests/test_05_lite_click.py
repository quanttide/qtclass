"""场景 05 · 前端点按钮。

前面几个场景都在 curl 层，这一格把最后一格补上：浏览器里真人点「报名」。
用同一份 token 注入 localStorage 进登录态，让页面自己在学习页报名，再看两处结果：
  1. 页面里该班进入「我的班」
  2. provider 上游学习云的落盘记录里多出这条班
另跑一遍未登录访客，断言只给「登录后报名」——未登录就有可点的报名按钮才是 bug。

无 chrome 时跳过（不算失败）：渲染这一步在 CI 里常常没有浏览器。
"""

from __future__ import annotations

import re
import shutil
import subprocess
from pathlib import Path

import pytest
import requests

from conftest import User, load_store
from stack import QTCLASS_ROOT

pytestmark = pytest.mark.browser

CLICK_HTML = """<!doctype html><meta charset="utf-8"><title>pending</title>
<script>localStorage.setItem('quanttide-auth-jwt', '__TOKEN__')</script>
<iframe id="f" src="/learning" style="width:1200px;height:1600px"></iframe>
<script>
const f = document.getElementById('f')
f.onload = () => setTimeout(() => {
  const d = f.contentDocument
  const text = d.body.innerText
  const before = (text.match(/报名/) || ['无按钮'])[0]
  const btn = [...d.querySelectorAll('button')].find(b => b.textContent.trim() === '报名')
  if (!btn) { document.title = 'NO_BUTTON | ' + before; return }
  btn.click()
  setTimeout(() => {
    const after = f.contentDocument.body.innerText
    const landed = after.includes('__COURSE_NAME__') && after.includes('已完成 0 个课时')
    document.title = (landed ? 'ENROLLED' : 'NOT_ENROLLED') + ' | 点前:' + before
  }, 4000)
}, 4000)
</script>
"""

ANON_HTML = """<!doctype html><meta charset="utf-8"><title>pending</title>
<iframe id="f" src="/learning" style="width:1200px;height:1600px"></iframe>
<script>
document.getElementById('f').onload = () => setTimeout(() => {{
  const d = document.getElementById('f').contentDocument
  const buttons = [...d.querySelectorAll('button')]
  const hasLoginButton = buttons.some(b => b.textContent.trim() === '登录后报名')
  const hasButton = buttons.some(b => b.textContent.trim() === '报名')
  document.title = 'ANON:' + (hasLoginButton ? '登录后报名' : 'NO_LOGIN_BUTTON') + '|可点:' + hasButton
}}, 4000)
</script>
"""


def _chrome() -> str | None:
    for candidate in ("google-chrome", "chromium", "chromium-browser"):
        if shutil.which(candidate):
            return candidate
    return None


def _dump_title(chrome: str, url: str, budget_ms: int) -> str:
    out = subprocess.run(
        [
            chrome,
            "--headless=new",
            "--disable-gpu",
            "--no-sandbox",
            f"--virtual-time-budget={budget_ms}",
            "--dump-dom",
            url,
        ],
        capture_output=True,
        text=True,
        timeout=180,
    ).stdout
    match = re.search(r"<title>([^<]*)</title>", out)
    return match.group(1) if match else ""


def _pick_target(content: dict, enrolled: set[str]) -> tuple[str, str, str] | None:
    """挑一条「招生中、未报名、且课程有 slug」的班，避免「已报名」短路掉点击。"""
    by_name = {c.get("name"): c.get("slug") for c in content["courses"]}
    by_slug = {c.get("slug"): c.get("slug") for c in content["courses"]}
    by_title = {c.get("title"): c.get("slug") for c in content["courses"]}
    for cls in content["classes"]:
        if cls.get("status") != "recruiting" or cls["id"] in enrolled:
            continue
        course = cls.get("course")
        slug = by_name.get(course) or by_slug.get(course) or by_title.get(course)
        if slug:
            course_name = next(
                (c.get("name") for c in content["courses"] if c.get("slug") == slug), slug
            )
            return cls["id"], slug, course_name
    return None


def test_visitor_sees_login_prompt_only(
    stack, lite: str, content: dict, store_rows: list[dict]
) -> None:
    """未登录访客只给登录入口，没有可点的报名按钮。"""
    chrome = _chrome()
    if chrome is None:
        pytest.skip("未装 chrome，浏览器场景跳过")

    enrolled = {r["classId"] for r in store_rows}
    target = _pick_target(content, enrolled)
    if target is None:
        pytest.skip("没有「招生中且未报名」的班可点")
    _, _, course_name = target

    stack.start_lite()
    dist = QTCLASS_ROOT / "src" / "lite" / "dist"
    harness = dist / "_e2e-anon.html"
    harness.write_text(ANON_HTML.format())
    try:
        title = _dump_title(chrome, f"{lite}/_e2e-anon.html", 25000)
    finally:
        harness.unlink(missing_ok=True)

    assert "登录后报名" in title and "可点:false" in title, (
        f"未登录访客的按钮状态不对：{title}"
    )


def test_clicking_enroll_updates_page_and_store(
    stack, lite: str, content: dict, user: User, store_rows: list[dict]
) -> None:
    """点学习页「报名」→ 该班进入「我的班」，且上游学习云落盘里多出这条班。"""
    chrome = _chrome()
    if chrome is None:
        pytest.skip("未装 chrome，浏览器场景跳过")

    enrolled = {r["classId"] for r in store_rows}
    target = _pick_target(content, enrolled)
    if target is None:
        pytest.skip("没有「招生中且未报名」的班可点")
    class_id, _, course_name = target

    stack.start_lite()
    dist = QTCLASS_ROOT / "src" / "lite" / "dist"
    harness = dist / "_e2e-click.html"
    harness.write_text(
        CLICK_HTML.replace("__TOKEN__", user.token).replace("__COURSE_NAME__", course_name)
    )
    try:
        title = _dump_title(chrome, f"{lite}/_e2e-click.html", 35000)
    finally:
        harness.unlink(missing_ok=True)

    assert "ENROLLED" in title and "点前:报名" in title, (
        f"点击没把该班切到我的班：{title}"
    )

    # 点击之后才落盘，所以这里重读——setup 时的快照看不到这次写入
    landed = [r for r in load_store(stack.store_path) if r["classId"] == class_id]
    assert landed, f"落盘记录里没有 {class_id}（前端可能只是改了界面）"
