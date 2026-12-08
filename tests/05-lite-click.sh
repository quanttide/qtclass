#!/usr/bin/env bash
# 场景 05 · 前端点按钮（依赖 01 的 token、02 的招生中班级）
#
# 前面几个场景都在 curl 层，这一场景把最后一格补上：浏览器里真人点「报名这个班」。
# 用同一份 token 注入 localStorage 进登录态，让页面自己点按钮，再看两处结果：
#   1. 页面变成「已报名」
#   2. provider 的落盘记录里多出这条班
# 另跑一遍未登录访客，断言只给「登录后报名」——未登录就有报名按钮才是 bug。
#
# 无 chrome 时跳过（不算失败）：渲染这一步在 CI 里常常没有浏览器。
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
source "$HERE/lib/assert.sh"
source "$HERE/lib/stack.sh"

LITE="http://127.0.0.1:$E2E_LITE_PORT"
TOKEN="$(cat "$E2E_WORK/token" 2>/dev/null || true)"
if [ -z "$TOKEN" ]; then
  echo "缺前置产物（token）——先跑 01" >&2
  exit 2
fi

CHROME=""
for candidate in google-chrome chromium chromium-browser; do
  if command -v "$candidate" > /dev/null 2>&1; then CHROME="$candidate"; break; fi
done
if [ -z "$CHROME" ]; then
  echo "  SKIP  未装 chrome，浏览器场景跳过"
  exit 0
fi

echo "── 05 前端点按钮"

# 挑一条还没报过名的招生中班级，避免「已报名」短路掉点击
COHORT_JSON="$(python3 - "$E2E_WORK/content.json" "$E2E_WORK/store/enrollments.json" << 'PY'
import json, sys
content = json.load(open(sys.argv[1]))
try:
    enrolled = {e["cohortId"] for e in json.load(open(sys.argv[2]))}
except FileNotFoundError:
    enrolled = set()
courses = {c["name"]: c["slug"] for c in content["courses"]}
for c in content["cohorts"]:
    if c.get("status") == "recruiting" and c["id"] not in enrolled and c["course"] in courses:
        print(c["id"], courses[c["course"]])
        break
PY
)"
read -r COHORT SLUG <<< "$COHORT_JSON"
if [ -z "${SLUG:-}" ]; then
  echo "  SKIP  没有「招生中且未报名」的班可点，跳过"
  exit 0
fi
echo "  目标：课程 $SLUG / 班级 $COHORT"

lite_build
lite_serve

DIST="$QTCLASS_ROOT/src/lite/dist"
cat > "$DIST/_e2e-click.html" << HTML
<!doctype html><meta charset="utf-8"><title>pending</title>
<script>localStorage.setItem('quanttide-auth-jwt', '$TOKEN')</script>
<iframe id="f" src="/courses/$SLUG" style="width:1200px;height:1600px"></iframe>
<script>
const f = document.getElementById('f')
f.onload = () => setTimeout(() => {
  const d = f.contentDocument
  const text = d.body.innerText
  const before = (text.match(/报名这个班|已报名|登录后报名/) || ['无按钮'])[0]
  const btn = [...d.querySelectorAll('button')].find(b => b.textContent.includes('报名这个班'))
  if (!btn) { document.title = 'NO_BUTTON | ' + before; return }
  btn.click()
  setTimeout(() => {
    const after = f.contentDocument.body.innerText
    document.title = (after.includes('已报名') ? 'ENROLLED' : 'NOT_ENROLLED') + ' | 点前:' + before
  }, 3000)
}, 3500)
</script>
HTML
cat > "$DIST/_e2e-anon.html" << HTML
<!doctype html><meta charset="utf-8"><title>pending</title>
<iframe id="f" src="/courses/$SLUG" style="width:1200px;height:1600px"></iframe>
<script>
document.getElementById('f').onload = () => setTimeout(() => {
  const text = document.getElementById('f').contentDocument.body.innerText
  const seen = (text.match(/报名这个班|已报名|登录后报名/) || ['无按钮'])[0]
  const hasButton = [...document.getElementById('f').contentDocument.querySelectorAll('button')]
    .some(b => b.textContent.includes('报名这个班'))
  document.title = 'ANON:' + seen + '|可点:' + hasButton
}, 3500)
</script>
HTML
trap 'rm -f "$DIST/_e2e-click.html" "$DIST/_e2e-anon.html"' EXIT

TITLE="$("$CHROME" --headless=new --disable-gpu --no-sandbox --virtual-time-budget=30000 \
  --dump-dom "$LITE/_e2e-click.html" 2>/dev/null | grep -o '<title>[^<]*</title>' | head -1)"
case "$TITLE" in
  *ENROLLED*"点前:报名这个班"*) pass "浏览器点「报名这个班」→ 页面变「已报名」" ;;
  *) fail "点击没把页面切到已报名：$TITLE" ;;
esac

if python3 -c 'import json,sys; rows=json.load(open(sys.argv[1])); sys.exit(0 if any(r["cohortId"]==sys.argv[2] for r in rows) else 1)' \
   "$E2E_WORK/store/enrollments.json" "$COHORT" 2>/dev/null; then
  pass "provider 落盘记录里多出 $COHORT"
else
  fail "provider 落盘记录里没有 $COHORT（前端可能只是改了界面）"
fi

ANON="$("$CHROME" --headless=new --disable-gpu --no-sandbox --virtual-time-budget=25000 \
  --dump-dom "$LITE/_e2e-anon.html" 2>/dev/null | grep -o '<title>[^<]*</title>' | head -1)"
case "$ANON" in
  *"登录后报名"*"可点:false"*) pass "未登录访客只给登录入口，没有报名按钮" ;;
  *) fail "未登录访客的按钮状态不对：$ANON" ;;
esac

exit 0
