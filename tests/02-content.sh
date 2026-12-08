#!/usr/bin/env bash
# 场景 02 · 内容契约（匿名可读）
#
# 前置：栈已起；不依赖 01——内容本来就是公开的，匿名读不到才是 bug。
# 产出：$E2E_WORK/content.json、$E2E_WORK/recruiting.json（招生中的班，供 03/05 取用）
#
# 断言取实际返回值，不写死条数：内容改了测试不用跟着改。
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
source "$HERE/lib/assert.sh"

PROV="http://127.0.0.1:$E2E_PROV_PORT"

echo "── 02 内容契约"

expect_status 200 "GET /content 可匿名取" "$PROV/content"
printf '%s' "$LAST_BODY" > "$E2E_WORK/content.json"

python3 - "$E2E_WORK/content.json" "$E2E_WORK/recruiting.json" << 'PY'
import json, sys
d = json.load(open(sys.argv[1]))
assert d.get("version") == 1, f"version={d.get('version')}"
for key in ("courses", "cohorts", "examples", "lessons", "tasks"):
    assert isinstance(d.get(key), list) and d[key], f"{key} 缺失或为空"
recruiting = [c for c in d["cohorts"] if c.get("status") == "recruiting"]
assert recruiting, "没有招生中的班，报名场景无从谈起"
json.dump(recruiting, open(sys.argv[2], "w"))
print(f"  version={d['version']} courses={len(d['courses'])} cohorts={len(d['cohorts'])} "
      f"lessons={len(d['lessons'])} tasks={len(d['tasks'])} 招生中={len(recruiting)}")
PY
if [ "$?" = "0" ]; then pass "五类内容齐全、version=1、有招生中的班"; else fail "/content 不合契约"; exit 1; fi

expect_status 200 "GET /cohorts 可匿名取" "$PROV/cohorts"
expect_status 200 "GET /courses 可匿名取" "$PROV/courses"
expect_status 200 "GET /healthz 可用" "$PROV/healthz"

# 预检：浏览器带 Authorization 前必先问一次；不处理会被前端误判成未登录
expect_status 204 "OPTIONS 预检 204" -X OPTIONS "$PROV/enroll" \
  -H "Origin: http://127.0.0.1:$E2E_LITE_PORT" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: authorization"
HEADERS="$(curl -s --noproxy '*' -m 10 -X OPTIONS -D - -o /dev/null "$PROV/enroll" \
  -H "Origin: http://127.0.0.1:$E2E_LITE_PORT" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: authorization")"
if printf '%s' "$HEADERS" | grep -qi "access-control-allow-headers: .*authorization"; then
  pass "预检允许 Authorization 头"
else
  fail "预检未允许 Authorization 头"
fi

exit 0
