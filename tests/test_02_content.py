"""场景 02 · 内容接口契约（匿名可读）。

不依赖 01——内容本来就是公开的，匿名读不到才是 bug。
断言取实际返回值，不写死条数：内容改了测试不用跟着改。
"""

from __future__ import annotations

import requests


def test_content_endpoints_are_anonymous(http: requests.Session, prov: str) -> None:
    """五个内容接口均可匿名取。"""
    for path in ("/levels", "/courses", "/classes", "/examples", "/lessons"):
        resp = http.get(f"{prov}{path}", timeout=20)
        assert resp.status_code == 200, f"{path} 失败 {resp.status_code}"


def test_content_contract(http: requests.Session, prov: str, content: dict) -> None:
    """五类内容齐全、有招生中的班；众包任务面已下线，学年模型去 track / difficulty。"""
    for key in ("levels", "courses", "classes", "examples", "lessons"):
        assert isinstance(content.get(key), list) and content[key], f"{key} 缺失或为空"
    for gone in ("tasks", "taskProgress"):
        assert gone not in content, f"{gone} 应已随众包任务面下线"
    assert all(isinstance(lv.get("key"), str) and lv.get("key") for lv in content["levels"]), "levels 字典缺 key"
    assert all(isinstance(c.get("level"), str) for c in content["courses"]), "courses[].level 应为学年字符串"
    assert all("track" not in c and "difficulty" not in c for c in content["courses"]), "courses 不应再带 track / difficulty"
    recruiting = [c for c in content["classes"] if c.get("status") == "recruiting"]
    assert recruiting, "没有招生中的班，报名场景无从谈起"


def test_content_endpoints_and_removed(http: requests.Session, prov: str) -> None:
    """/content 聚合接口与 /tasks 已下线（404）；/healthz 匿名可读。"""
    for path in ("/content", "/tasks"):
        gone = http.get(f"{prov}{path}", timeout=20)
        assert gone.status_code == 404, f"GET {path} 期望 404，实得 {gone.status_code}"
    resp = http.get(f"{prov}/healthz", timeout=20)
    assert resp.status_code == 200, f"GET /healthz 期望 200，实得 {resp.status_code}"


def test_preflight_returns_204(http: requests.Session, prov: str, lite: str) -> None:
    """浏览器带 Authorization 前必先问一次 OPTIONS；不处理会被前端误判成未登录。"""
    resp = http.options(
        f"{prov}/enroll",
        headers={
            "Origin": lite,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "authorization",
        },
        timeout=20,
    )
    assert resp.status_code == 204, f"预检期望 204，实得 {resp.status_code}"


def test_preflight_allows_authorization_header(
    http: requests.Session, prov: str, lite: str
) -> None:
    """预检必须显式放行 Authorization 头，否则浏览器不会真发请求。"""
    resp = http.options(
        f"{prov}/enroll",
        headers={
            "Origin": lite,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "authorization",
        },
        timeout=20,
    )
    allowed = resp.headers.get("Access-Control-Allow-Headers", "")
    assert "authorization" in allowed.lower(), (
        f"预检未允许 Authorization 头，实得 {allowed!r}"
    )
