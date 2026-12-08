#!/usr/bin/env bash
# 场景 03 · 报名（依赖 01 的 token、02 的招生中班级）
#
# 验六件事，顺序即语义：
#   1. 无凭据             → 401，且不落记录
#   2. 假 token           → 401（真去问了身份云，不是本地放行）
#   3. 真 token 报名      → 201，记录里 subject 就是 01 拿到的那个
#   4. 同一班再报一次     → 200 created=false（幂等，不长第二条账）
#   5. 报名列表           → 含该班
#   6. 未知班 404 / 非招生中 409（报名只认仓内班级表）
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
source "$HERE/lib/assert.sh"

PROV="http://127.0.0.1:$E2E_PROV_PORT"
STORE="$E2E_WORK/store/enrollments.json"

TOKEN="$(cat "$E2E_WORK/token" 2>/dev/null || true)"
SUBJECT="$(cat "$E2E_WORK/subject" 2>/dev/null || true)"
COHORT="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))[0]["id"])' "$E2E_WORK/recruiting.json" 2>/dev/null || true)"
if [ -z "$TOKEN" ] || [ -z "$COHORT" ]; then
  echo "缺前置产物（token / 招生中班级）——先跑 01、02；单跑场景用 run-e2e.sh --only 01,02,03" >&2
  exit 2
fi

echo "── 03 报名（班级 $COHORT）"

expect_status 401 "无凭据报名被拒" -X POST "$PROV/enroll" \
  -H 'Content-Type: application/json' -d "{\"cohortId\":\"$COHORT\"}"
expect_body "authorization required" "拒绝理由说清是缺凭据"

expect_status 401 "假 token 报名被拒" -X POST "$PROV/enroll" \
  -H 'Authorization: Bearer not-a-real-token' \
  -H 'Content-Type: application/json' -d "{\"cohortId\":\"$COHORT\"}"

# 前两步都不该落记录：这是「401 只是嘴上说说」和「真的没写」的区别
if [ -f "$STORE" ] && [ "$(python3 -c 'import json,sys; print(len(json.load(open(sys.argv[1]))))' "$STORE")" != "0" ]; then
  fail "被拒的请求却落了记录"
else
  pass "被拒的请求没有落记录"
fi

expect_status 201 "真 token 报名成功" -X POST "$PROV/enroll" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d "{\"cohortId\":\"$COHORT\"}"
expect_body "$SUBJECT" "记录里的 subject 是身份云给的 id"

expect_status 200 "重复报名幂等" -X POST "$PROV/enroll" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d "{\"cohortId\":\"$COHORT\"}"
expect_body '"created":false' "重复报名回既有记录"

expect_status 200 "GET /enrollments 取自己的名单" "$PROV/enrollments" \
  -H "Authorization: Bearer $TOKEN"
expect_body "$COHORT" "名单里含刚报的班"

N="$(python3 -c 'import json,sys; print(len(json.load(open(sys.argv[1]))))' "$STORE" 2>/dev/null || echo 0)"
if [ "$N" = "1" ]; then pass "落盘记录只有一条（幂等真的生效）"; else fail "落盘记录 $N 条，期望 1"; fi

expect_status 404 "未知班级 404" -X POST "$PROV/enroll" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"cohortId":"no-such-cohort"}'

# 非招生中的班：从内容里找一条状态不是 recruiting 的；全都招生中则跳过
RUNNING="$(python3 - "$E2E_WORK/content.json" << 'PY'
import json, sys
d = json.load(open(sys.argv[1]))
print(next((c["id"] for c in d["cohorts"] if c.get("status") != "recruiting"), ""))
PY
)"
if [ -n "$RUNNING" ]; then
  expect_status 409 "非招生中班级报名被拒" -X POST "$PROV/enroll" \
    -H "Authorization: Bearer $TOKEN" \
    -H 'Content-Type: application/json' -d "{\"cohortId\":\"$RUNNING\"}"
  expect_body "not open for enrollment" "拒绝理由说清是班级状态"
else
  echo "  SKIP  内容里没有非招生中的班，409 断言跳过"
fi

exit 0
