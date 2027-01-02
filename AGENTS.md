# AGENTS.md - qtclass

维护流程见 [CONTRIBUTING.md](./CONTRIBUTING.md)。

## 操作规则

- 每次操作以后 commit and push；
- 发布只走 Actions → Release 工作流（`scope` + `stage`），不得手打 tag；发布工作流用发布 App 令牌建 tag/Release（需要仓库 variable `QT_RELEASE_APP_ID`、secret `QT_RELEASE_APP_PRIVATE_KEY`）。
- 禁止自主 tag 正式版；
- tag 已推送但构建或部署失败未发布时，不改写已推 tag，改发下一个版本号（预发布顺延，如 alpha.1 → alpha.2），失败版本留记录。
