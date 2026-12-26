# 量潮课堂课程展示站

量潮课堂招生门面站，基于 React + TypeScript + Vite 构建。

## 功能

- 首页 `/`：量潮课堂介绍、与浙江理工大学的校企合作、成长路径（静态副本 `data/home/index.md`）
- 课堂 `/classroom`：三个班的招生卡片；B 企业定制与 G 校企合作在标准课下方
- 班级详情 `/classroom/:slug`：渲染对应招生公告全文（`data/classroom/*.md`）
- 实践 `/practice`：实训基地的模式介绍（`data/practice/index.md`）
- 旧 `/prices` 跳转 `/classroom`，避免外链失效
- Lite 引用：导航不再放 Lite / Studio 入口；Lite 在班级详情正文中链接

## 开发

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 运行测试
npm test

# 预览生产版本
npm run preview
```

## 技术栈

- React 19
- TypeScript
- Vite
- React Router
- Vitest

## 项目结构

```
data/                    # 内容数据（置于 src 之外）
├── home/index.md        # 首页介绍
├── classroom/*.md       # 班级招生公告静态副本（源：宣传册 qtclass/classroom/）
├── practice/index.md    # 实践模式介绍
└── learning/            # 旧训练营与价格副本，暂无消费方，待归属
src/
├── App.tsx              # 路由装配（/、/classroom、/classroom/:slug、/practice）
├── routes.ts            # 路由路径与班级地址
├── main.tsx             # 入口文件
├── App.css / index.css  # 样式
├── components/
│   ├── Layout.tsx       # 站点外框（首页 / 课堂 / 实践导航 + 页头 + 内容区）
│   └── Markdown.tsx     # markdown 渲染（react-markdown + remark-gfm）
├── models/
│   └── classroom.ts     # 课堂卡片元数据与班级正文装载
├── pages/
│   ├── Home.tsx         # 首页（介绍与校企合作）
│   ├── Classroom.tsx    # 课堂（招生卡片 + 定制合作）
│   ├── ClassroomDetail.tsx # 班级详情
│   └── Practice.tsx     # 实践（实训基地模式）
└── utils/
    └── frontmatter.ts   # 元数据解析与剥离
```

## 内容数据

`data/` 下的 markdown 为上游内容的静态副本，页面经 `import.meta.glob` 扫描文件（根锚定路径 `/data/...`）并剥离 frontmatter。来源与同步方法的现状见 provider plan（`GET /repos/qtclass/scopes/site/versions/v0.2.2/plan`）。
