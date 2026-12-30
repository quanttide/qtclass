# qtclass-provider ROADMAP

现状见 [`STATUS.md`](STATUS.md)；本文件只写 provider 正式版规划；发布安排见 [`TODO.md`](TODO.md)。版本号由用户拍板；本文不改 `CHANGELOG.md` 版本节、不打 tag。

## 正式版

### `v0.6.1`（已发布）

2026-12-28 发布：提供 `GET /portfolios`、`GET /learners/{learnerSlug}/portfolios/{workSlug}`、`GET /learners/{learnerSlug}/portfolios/{workSlug}/content/{path...}` 三条作品只读接口；`/content` v4、报名、支付、钱包与身份接口保持不破坏；不持作品数据、不接 Gitea token、不缓存作品字节、不做作品写操作。

### 下一正式版（版本号待用户确定）

- 在 `internal/learn` 接入学习云的班级作业清单与作品所属作业数据，对调用方提供稳定只读接口与字段；补错误映射与测试。
- 保持现有 `/portfolios`、`/learners/...` 与 `/content` v4 接口不破坏；不新增自有存储、不接 Gitea 凭据、不做作品写操作。
- 接口字段与路径随学习云数据确认后写入 `docs/api-references/provider.md`；未上线前不写成当前产品事实。

### R3「我的作品」（版本号待用户确定）

- 依赖身份云 `sub` 与学习云 `learner_id`/slug 映射；在作业与作品归属接口就绪后提供“我的作品”所需只读接口。
