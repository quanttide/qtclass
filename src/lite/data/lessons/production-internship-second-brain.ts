import type { Lesson } from '../../src/models/lesson'

// 生产实习第 2 课。文字与步骤源自 data/profile/production-internship/lesson1-second-brain/index.json（内容不改写，只换载体）
const lesson: Lesson = {
  name: 'production-internship-second-brain',
  course: '生产实习',
  title: '使用量潮第二大脑',
  description: '四步跑通一次完整实操：装好含子模块的仓库、认清三轴与统一结构、建一个下级第二大脑、按层级逐级提交。',
  status: 'published',
  kicker: '生产实习 · 第 2 课',
  lede: '第二大脑是量潮所有事实的落点。这一课不读概念，直接把仓库跑起来：装好、认清结构、建一个新领域仓、把改动逐级推上去。',
  steps: [
    {
      num: 1,
      title: '装好并打开第二大脑',
      do: '克隆量潮第二大脑，连同它的全部子模块，然后用编辑器打开根目录当工作区。',
      blocks: [
        {
          kind: 'copy',
          label: '点按钮一键复制',
          text: 'git clone --recurse-submodules https://github.com/quanttide/quanttide.git',
        },
        {
          kind: 'note',
          label: '子模块的三个坑',
          lines: [
            '子模块目录是空的不是坏了：先 git submodule update --init --recursive 递归初始化。',
            '子模块锁定在某个提交、不是分支头：要同步远端用 git submodule update --remote。',
            '子模块里的 .git 是一个文件、不是目录：它只记着父仓库给的位置。',
          ],
        },
      ],
    },
    {
      num: 2,
      title: '认清三轴与统一结构，建一个下级第二大脑',
      do: '先认清三条轴，再按统一结构建一个新领域仓，最后挂进父仓库的 domains/。',
      blocks: [
        {
          kind: 'note',
          label: '三条正交轴',
          lines: [
            '范畴轴 categories/：我怎么运行——工程标准、工作档案、平台资源',
            '领域轴 domains/：我关心什么——数据工程、课程研发这些领域',
            '主体轴 defaults/：我是谁——法人主体档案',
          ],
        },
        {
          kind: 'note',
          label: '每个第二大脑的统一结构',
          lines: [
            'data/（陈述性记忆）+ docs/（程序性记忆）+ apps/ + packages/ + examples/',
            '信息集中回流、跨域关联可分析——结构对了，后面才谈得上分析。',
          ],
        },
        {
          kind: 'copy',
          label: '建好新领域仓后，用这句把它挂进父仓库',
          text: 'git submodule add <仓库地址> domains/<领域名>',
        },
        {
          kind: 'note',
          label: '挂完还要登记两处',
          lines: [
            '写入 .gitmodules，并在 domains/README.md 的领域清单里登记。',
            '再把新仓作为工作区打开，先建 index.md 当板块入口，按需登记 _toc.yml。',
            '目录名用实际结构，不用抽象概念；有实体才建目录，但预留目录和占位文件也是有效的架构声明，不要擅自删。',
          ],
        },
      ],
    },
    {
      num: 3,
      title: '逐级提交',
      do: '每层都是独立仓库：先去子模块提交推送，再回父仓库更新指针。',
      blocks: [
        {
          kind: 'note',
          label: '顺序不能反',
          lines: [
            '在子模块内 git add → git commit → git push',
            '回到父仓库 git add <子模块路径> 更新指针 → commit → push',
            '有多层嵌套（领域仓 → 子模块 → 再下一级）就逐级往外，一层一层提交到最外层',
            '提交信息写 <type>: <subject>（feat / fix / docs / style / refactor / chore），一次一笔完整独立的变更',
          ],
        },
        {
          kind: 'note',
          label: '改错层级了怎么办',
          lines: [
            '在父仓库直接改了子模块内容：撤销，回到子模块仓库重做——父仓库只追踪指针。',
            '子模块提交完父仓库还显示旧指针：说明忘了回父仓库 git add <子模块路径>。',
            '提交前先 git status、git diff 看一眼，只含预期变更再提交。',
          ],
        },
      ],
    },
    {
      num: 4,
      title: '整理信息架构（一次只展开一层）',
      do: '三轴与统一结构最容易一次全摊开，新人第一眼就迷路。把入口收成一层：只回答「我现在在哪、下一步把东西放哪」。',
      blocks: [
        {
          kind: 'copy',
          label: '点按钮一键复制，发给 AI',
          text: '这份材料一屏塞了太多信息。按「渐进式披露」重排：像拍电影一样，把读者从看到到做成分成有先后的几幕，每一幕只讲一件事、只留一个当前动作；上一幕没做完，下一幕不出现。不加新内容，只重排已有内容。第一屏只放「你现在在这一层」和一个「往下走」的入口。',
        },
        {
          kind: 'note',
          label: '两条边界',
          lines: [
            '每层最多七个条目，超过就再分一层。',
            '不在入口并列三个仓库的完整结构——那是给已经熟的人看的。',
          ],
        },
      ],
    },
  ],
  tip: '这节课的坑几乎都出在层级上：内容没错、放错层，等于没做。每动完一处先问一句「这东西的事实源在哪一层」。',
  foot: '先跑通一次完整实操，再谈体系',
}

export default lesson
