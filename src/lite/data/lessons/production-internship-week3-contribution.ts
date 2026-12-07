import type { Lesson } from '../../src/models/lesson'

// 生产实习第 3 周课时。文字与步骤源自任务档案 contribution-qtclass-site.md、contribution-qtclass-lite.md（不改写，只换载体）
const lesson: Lesson = {
  name: 'production-internship-week3-contribution',
  course: '生产实习',
  title: '第三周：把你的名字留在 commit 上',
  description: '上周的 Issue 被受理了，这一周在它上面开 PR、过评审、合进主分支，拿到带你署名的 commit。',
  status: 'published',
  kicker: '生产实习 · 第 3 周',
  phase: '四周 · 一个 Phase',
  lede: '提案只到 Issue 被受理为止：账号里留下一条被认了的问题，没有改动。这一段接着走——改代码、过评审、合进去，让 commit 上是你的名字。',
  steps: [
    {
      num: 1,
      title: '挑一条已受理的 Issue，先回帖把范围说清',
      do: '从 quanttide/qtclass 现有已受理的 #1（数据模型讨论）、#2（lite UI 细节）里挑一条，在 Issue 里回帖写清你要改的范围与完成判据。',
      blocks: [
        {
          kind: 'note',
          label: '写得含糊就继续问',
          lines: [
            '范围没定就动手是抢跑：先让维护者在 Issue 里确认「改这几处、到这里为止」。',
            '想扩大范围，先回 Issue 里说，改完一轮再动。',
          ],
        },
      ],
    },
    {
      num: 2,
      title: '开 PR：从 main 切分支，标题带 Issue 号',
      do: '描述写清三件：改了什么、动了哪些路径、怎么自测。一次只做一件事。',
      blocks: [
        {
          kind: 'note',
          label: '别做的事',
          lines: [
            '范围外的文件不动：Site 的改动别顺手动 Lite，Lite 的改动别顺手改课时数据。',
            '一个 PR 里塞多件事，评审时会被打回拆开。',
          ],
        },
      ],
    },
    {
      num: 3,
      title: '本地先跑过 CI 那三件',
      do: '在对应目录跑：npx tsc --noEmit、npx eslint .、npm test。Lite 在 src/lite，Site 在 src/site。',
      blocks: [
        {
          kind: 'copy',
          label: 'Lite 侧（点按钮复制）',
          text: 'cd src/lite && npx tsc --noEmit && npx eslint . && npm test',
        },
        {
          kind: 'copy',
          label: 'Site 侧（点按钮复制）',
          text: 'cd src/site && npx tsc --noEmit && npx eslint . && npm test',
        },
        {
          kind: 'note',
          label: '还要带上测试',
          lines: ['改动的行为要有对应测试：新增或更新断言，别让 CI 靠运气过。'],
        },
      ],
    },
    {
      num: 4,
      title: '过评审：意见在同一个 PR 里改完',
      do: '评审提的问题都在这个 PR 内改，不另开新 PR；改完等我再看一轮，合并不是你自己点。',
      blocks: [
        {
          kind: 'note',
          label: '常见退回',
          lines: [
            '只改了页面没改测试',
            '描述里没写动了哪些路径，评审要自己去 diff 里找',
            '把两件事塞进一个 PR',
          ],
        },
      ],
    },
    {
      num: 5,
      title: '合入并留痕：回帖 commit 号，关掉 Issue',
      do: 'PR 合并后在 Issue 里回帖合并后的 commit 号，然后把 Issue 关闭。',
      blocks: [
        {
          kind: 'note',
          label: '三件缺一不算完成',
          lines: [
            '一条被关闭的 Issue',
            '一个已合并的 PR',
            '一个带你署名的 commit 号（GitHub 账号与任务认领的一致）',
          ],
        },
      ],
    },
  ],
  tip: 'Issue 没受理就动手是抢跑；只提 PR 不指 Issue 是无据；合了但 commit 上没有你的名字是没成。',
  foot: '第一次合入之后，你就从用户跨到贡献者了',
}

export default lesson
