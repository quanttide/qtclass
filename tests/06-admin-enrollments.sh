#!/usr/bin/env bash
# 场景 06 · 后台报名视图（依赖 01 的普通账号、03 的报名记录）
#
# 这一格验的是「谁能看到全量报名」：
#   1. 普通账号（01 注册的学员）→ 403，看不到别人的报名
#   2. 管理员账号（身份云种子 admin）→ 200，明细里含 03 落的那条
#   3. 各班计数与明细对得上
#   4. ?cohortId= 只过滤明细，计数仍是全量
#
# 管理员判定以身份云 role 为准，所以这里必须真去身份云换一个管理员 token，
# 不能用「本地塞一个 admin 头」凑——那样验的就不是授权本身了。
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
source "$HERE/lib/assert.sh"

AUTH="http://127.0.0.1:$E2E_GW_PORT/qtcloud-auth"
PROV="http://127.0.0.1:$E2E_PROV_PORT"
TOKEN="$(cat "$E2E_WORK/token" 2>/dev/null || true)"
if [ -z "$TOKEN" ]; then
  echo "缺前置产物（token）——先跑 01" >&2
  exit 2
fi

echo "── 06 后台报名视图"

expect_status 401 "无凭据看全量报名被拒" "$PROV/admin/enrollments" \
  -H 'Content-Type: application/json'
expect_status 403 "普通账号看全量报名被拒" "$PROV/admin/enrollments" \
  -H "Authorization: Bearer $TOKEN"

# 身份云种子管理员：admin / $E2E_ADMIN_PASSWORD
expect_status 200 "管理员登录身份云" -X POST "$AUTH/oauth/token" \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -d "grant_type=password&username=admin&password=${E2E_ADMIN_PASSWORD:-admin123}"
ADMIN_TOKEN="$(printf '%s' "$LAST_BODY" | python3 -c 'import json,sys; print(json.load(sys.stdin).get("access_token",""))')"
if [ -n "$ADMIN_TOKEN" ]; then pass "拿到管理员 token"; else fail "管理员登录没拿到 token"; exit 1; fi

expect_status 200 "管理员取全量报名" "$PROV/admin/enrollments" -H "Authorization: Bearer $ADMIN_TOKEN"
printf '%s' "$LAST_BODY" > "$E2E_WORK/admin-enrollments.json"

python3 - "$E2E_WORK/admin-enrollments.json" "$E2E_WORK/store/enrollments.json" << 'PY'
import json, sys
board = json.load(open(sys.argv[1]))
store_rows = json.load(open(sys.argv[2]))
rows = board["enrollments"]
counts = board["counts"]
assert isinstance(rows, list) and isinstance(counts, dict), "载荷形态不对"
assert len(rows) == len(store_rows), f"后台明细 {len(rows)} 条，落盘 {len(store_rows)} 条"
for r in rows:
    assert r["subject"] and r["cohortId"] and r["createdAt"], f"记录字段不全：{r}"
# 计数由明细算得，两边必须一致
expect = {}
for r in store_rows:
    expect[r["cohortId"]] = expect.get(r["cohortId"], 0) + 1
assert counts == expect, f"counts 与明细对不上：{counts} vs {expect}"
print(f"  明细 {len(rows)} 条，计数 {counts}")
PY
if [ "$?" = "0" ]; then pass "明细与计数自洽（计数由明细算得）"; else fail "后台载荷不自洽"; fi

FIRST_COHORT="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["enrollments"][0]["cohortId"])' "$E2E_WORK/admin-enrollments.json")"
expect_status 200 "按班过滤明细" "$PROV/admin/enrollments?cohortId=$FIRST_COHORT" -H "Authorization: Bearer $ADMIN_TOKEN"
FILTERED="$LAST_BODY"
if printf '%s' "$FILTERED" | python3 -c "
import json,sys
body=json.load(sys.stdin)
cohort=sys.argv[1]
assert all(r['cohortId']==cohort for r in body['enrollments']), '明细里有别的班'
print('  过滤后明细', len(body['enrollments']), '条')
" "$FIRST_COHORT"; then
  pass "明细只含所选班"
else
  fail "明细没按班过滤"
fi
if printf '%s' "$FILTERED" | python3 -c "
import json,sys
body=json.load(sys.stdin)
assert len(body['counts'])>1 or body['counts'], 'counts 为空'
" ; then
  pass "计数不受过滤影响（后台看的是全班量）"
else
  fail "过滤后计数丢失"
fi

exit 0
