"""场景 07 · 内容接口冷启动模拟。

在 lite 起好后，让 provider 前端的冷启动代理把内容接口最初的若干次请求
依次返回 502/503/504；断言：
  1. 「我的」页不依赖内容接口，冷启动期间仍可直接读出账号信息；
  2. 课程页先出现「正在唤醒」提示，自动重试后恢复出课程卡；
  3. 页面只请求逐资源接口，不请求已下线的 /content。

浏览器用例按既有约定：无 chrome 时跳过（不算失败）。
"""

from __future__ import annotations

import re
import shutil
import subprocess

import pytest

from conftest import User
from stack import QTCLASS_ROOT

pytestmark = pytest.mark.browser

CONTENT_PATHS = {"/levels", "/courses", "/classes", "/examples", "/lessons", "/content"}

MINE_HTML = """<!doctype html><meta charset="utf-8"><title>pending</title>
<script>localStorage.setItem('quanttide-auth-jwt', '__TOKEN__')</script>
<iframe id="f" src="/mine" style="width:1200px;height:1600px"></iframe>
<script>
const f = document.getElementById('f');
f.onload = () => setTimeout(() => {
  const text = f.contentDocument.body.innerText || '';
  const ok = text.includes('__USERNAME__');
  document.title = 'MINE|' + (ok ? 'OK' : 'NO') + '|' + text.replace(/\\s+/g, ' ').slice(0, 80);
}, 12000);
</script>
"""

CLASSROOM_HTML = """<!doctype html><meta charset="utf-8"><title>pending</title>
<iframe id="f" src="/" style="width:1200px;height:1600px"></iframe>
<script>
const f = document.getElementById('f');
let sawWaking = false;
let timer = null;
f.onload = () => {
  timer = setInterval(() => {
    try {
      const text = f.contentDocument.body.innerText || '';
      if (text.includes('正在唤醒')) sawWaking = true;
    } catch (e) {}
  }, 100);
  setTimeout(() => {
    clearInterval(timer);
    const text = f.contentDocument.body.innerText || '';
    const recovered = text.includes('示例创意') && text.includes('示例编程') && !text.includes('内容加载失败');
    document.title = 'CLASS|wake:' + sawWaking + '|rec:' + recovered + '|' + text.replace(/\\s+/g, ' ').slice(0, 80);
  }, 20000);
};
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
        timeout=240,
    ).stdout
    match = re.search(r"<title>([^<]*)</title>", out)
    return match.group(1) if match else ""


def _paths_of(requests: list[str]) -> list[str]:
    paths = []
    for line in requests:
        parts = line.split(" ", 1)
        if len(parts) == 2:
            paths.append(parts[1])
    return paths


def test_mine_readable_during_content_cold_start(stack, lite: str, user: User) -> None:
    chrome = _chrome()
    if chrome is None:
        pytest.skip("未装 chrome，浏览器场景跳过")

    stack.start_lite()
    stack.reset_cold_start()
    baseline = len(stack.proxy_requests())
    stack.configure_cold_start(failures=2, statuses=(502, 503, 504))
    dist = QTCLASS_ROOT / "src" / "lite" / "dist"
    harness = dist / "_e2e-cold-mine.html"
    harness.write_text(
        MINE_HTML.replace("__TOKEN__", user.token).replace("__USERNAME__", user.username)
    )
    try:
        title = _dump_title(chrome, f"{lite}/_e2e-cold-mine.html", 30000)
    finally:
        harness.unlink(missing_ok=True)
        stack.reset_cold_start()

    assert "MINE|OK" in title, f"冷启动期间「我的」页不可读：{title}"
    paths = _paths_of(stack.proxy_requests()[baseline:])
    # 「我的」页账号卡不等待内容；我报的班区块按需取班级/课程，但任何路径都不请求 /content
    assert "/content" not in paths, f"「我的」页请求了已下线的 /content：{paths}"


def test_classroom_shows_waking_then_recovers_without_content_endpoint(
    stack, lite: str
) -> None:
    chrome = _chrome()
    if chrome is None:
        pytest.skip("未装 chrome，浏览器场景跳过")

    stack.start_lite()
    stack.reset_cold_start()
    baseline = len(stack.proxy_requests())
    stack.configure_cold_start(failures=2, statuses=(502, 503, 504))
    dist = QTCLASS_ROOT / "src" / "lite" / "dist"
    harness = dist / "_e2e-cold-class.html"
    harness.write_text(CLASSROOM_HTML)
    try:
        title = _dump_title(chrome, f"{lite}/_e2e-cold-class.html", 45000)
    finally:
        harness.unlink(missing_ok=True)
        stack.reset_cold_start()

    assert "CLASS|wake:true|rec:true" in title, f"课程页冷启动未唤醒后恢复：{title}"
    paths = _paths_of(stack.proxy_requests()[baseline:])
    assert "/content" not in paths, f"课程页请求了已下线的 /content：{paths}"
    # 两次失败 + 一次成功：冷启动重试确实走过内容接口
    assert paths.count("/courses") >= 3, f"课程接口没走重试：{paths}"
    assert paths.count("/levels") >= 3, f"学年接口没走重试：{paths}"
