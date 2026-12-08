#!/usr/bin/env bash
# 场景 04 · 记录真的落盘（依赖 03 已报名）
#
# 只验一件事，但它决定这条路能不能算数：**重启进程后名单还在**。
# 不重启就断言「列表里有」，验的只是内存——容器回收后学员的报名会静静消失，
# 那是这个功能最坏的失败方式。
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
source "$HERE/lib/assert.sh"
source "$HERE/lib/stack.sh"

PROV="http://127.0.0.1:$E2E_PROV_PORT"
TOKEN="$(cat "$E2E_WORK/token" 2>/dev/null || true)"
if [ -z "$TOKEN" ]; then
  echo "缺前置产物（token）——先跑 01" >&2
  exit 2
fi

echo "── 04 记录落盘（重启 provider）"

BEFORE="$(curl -s --noproxy '*' -m 20 "$PROV/enrollments" -H "Authorization: Bearer $TOKEN" \
  | python3 -c 'import json,sys; print(",".join(e["cohortId"] for e in json.load(sys.stdin)["enrollments"]))')"
echo "  重启前名单：$BEFORE"

provider_restart

expect_status 200 "重启后服务恢复" "$PROV/healthz"
expect_status 200 "重启后名单仍可取" "$PROV/enrollments" -H "Authorization: Bearer $TOKEN"
AFTER="$(printf '%s' "$LAST_BODY" | python3 -c 'import json,sys; print(",".join(e["cohortId"] for e in json.load(sys.stdin)["enrollments"]))')"

if [ "$AFTER" = "$BEFORE" ] && [ -n "$AFTER" ]; then
  pass "重启前后名单一致（$AFTER）"
else
  fail "重启后名单变了：『$BEFORE』→『$AFTER』"
fi

exit 0
