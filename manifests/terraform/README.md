# qtclass 部署选型（IaC）

对齐 qtcloud-delib 的部署模式（系统级资源由 quanttide-platform 管理），作为 Terraform 基础设施代码的设计依据。

## 环境与状态

| 环境 | `environment` | `base_domain` | 状态 key（桶 `quanttide-terraform-state`） | 独立桶名 |
| :-- | :-- | :-- | :-- | :-- |
| prod | `prod` | `quanttide.com` | `qtclass/terraform.tfstate` | `oss_site_bucket=qtclass-site`、`oss_lite_bucket=qtclass-lite`、`oss_studio_bucket=qtclass-studio`、`oss_docs_bucket=qtclass-docs` |
| staging | `staging` | `quanttidetech.com` | `qtclass/staging.tfstate` | `oss_site_bucket=qtclass-staging-site`、`oss_lite_bucket=qtclass-staging-lite`、`oss_studio_bucket=qtclass-staging-studio`、`oss_docs_bucket=qtclass-staging-docs` |

- 两份状态互不覆盖：prod 与 staging 用不同 `TF_STATE_KEY`；staging 只操作自己的状态文件与独立桶，不碰 prod 资源。
- 资源命名：FC 函数与 RAM 角色按 `app_name_prefix = <project>-<environment>` 区分（prod 为 `qtclass-prod`，staging 为 `qtclass-staging`）；CDN 域名与 DNS 根域由 `var.base_domain` 派生（`class.${var.base_domain}`、`lite.class.${var.base_domain}`、`studio.class.${var.base_domain}`、`docs.class.${var.base_domain}`）；桶名由 `oss_site_bucket` / `oss_lite_bucket` / `oss_studio_bucket` / `oss_docs_bucket` 传入，staging 使用上表新桶名，不复用 prod 桶。
- prod 默认值保持不变（`environment=prod`、`base_domain=quanttide.com`、prod 桶名）；不重建已有 prod 资源。
- staging 初始化示例（只读 plan，不写状态）：

  ```sh
  terraform init \
    -backend-config="bucket=quanttide-terraform-state" \
    -backend-config="key=qtclass/staging.tfstate" \
    -backend-config="region=cn-hangzhou"
  terraform plan \
    -var="environment=staging" -var="base_domain=quanttidetech.com" \
    -var="oss_site_bucket=qtclass-staging-site" \
    -var="oss_lite_bucket=qtclass-staging-lite" \
    -var="oss_studio_bucket=qtclass-staging-studio" \
    -var="oss_docs_bucket=qtclass-staging-docs" \
    -var="image=unused-by-plan" \
    -var="qtcloud_auth_client_id=unused-by-plan" \
    -var="qtcloud_auth_client_secret=unused-by-plan"
  ```

- 前端 static 站点的 staging 回读域名为 `class.quanttidetech.com` / `lite.class.quanttidetech.com` / `studio.class.quanttidetech.com` / `docs.class.quanttidetech.com`；后端 provider 的 staging 网关域名为 `api.quanttidetech.com`（网关域名登记不在本目录）。

## 部署选型

| 维度 | 选型 | 说明 |
|------|------|------|
| 客户端形态 | Flutter Web（在线播放器） | `src/studio`，`flutter build web --release` 产出站点 |
| 发布分发 | 阿里云 OSS 桶 `qtclass-studio` | 静态网站托管（index.html 默认页）+ 公共读 |
| CDN | 阿里云 CDN `class.quanttide.com` | 源站 OSS（域名回源），泛域名证书 `*.quanttide.com`（acme.sh 签发，续期后重跑 `scripts/configure-class-cdn.sh`） |
| 桌面分发 | **暂缓** | Linux bundle 已从 OSS 下线（`deploy-studio.yml` 现仅部署 Web）；恢复时补回 Linux 构建与上传 |
| 服务端 | **不适用** | qtclass 为纯客户端，无服务端部署（LMS 能力已迁至 qtcloud-learn，其服务端见 qtcloud-learn IaC） |

## 本 IaC 范围

- **应用级**（`qtclass-<env>` 命名）：OSS 发布分发桶 `qtclass-studio`（`studio.tf`：桶 + 静态网站托管 + 公共读 + 关闭阻止公共访问）
- **不含** 服务计算、数据库、API 网关（客户端无服务端）；CDN / DNS / 证书无组织级 IaC 先例（对齐 qtcloud-delib），在控制台配置并记录于本文件

## studio 客户端发布

- 基础设施：`terraform apply`（`studio.tf`）
- 构建上传：`.github/workflows/deploy-studio.yml`（推送 tag `studio/*` 触发 → flutter build web → ossutil cp → 刷新 CDN）

## 关键操作记录（手动部署踩坑）

1. **阻止公共访问**：2023 后新 OSS 桶默认开启"阻止公共访问"，即使 ACL=public-read 匿名访问也返回 `AccessDenied`（`The bucket you access does not belong to you`）。已通过 `PutBucketPublicAccessBlock`（`BlockPublicAccess=false`）关闭，并在 `studio.tf` 固化；如重建桶需注意。
2. **静态网站托管**：桶需配置 `website`（index.html 默认页），否则 CDN 根路径 403。
3. **CDN 配置**（控制台/CLI 完成，`scripts/configure-class-cdn.sh` 固化证书与 DNS）：
   - `AddCdnDomain`：`class.quanttide.com`，源站 OSS `qtclass-studio.oss-cn-hangzhou.aliyuncs.com`（type=oss, port=443）
   - HTTPS：上传 `*.quanttide.com` 证书（`SetCdnDomainSSLCertificate`，acme.sh 3 个月续期）
   - DNS：`class.quanttide.com` CNAME → `class.quanttide.com.w.kunlunaq.com`

## 使用

```sh
terraform init \
  -backend-config="bucket=quanttide-terraform-state" \
  -backend-config="key=qtclass/terraform.tfstate" \
  -backend-config="region=cn-hangzhou"
terraform plan -var-file=terraform.tfvars
terraform apply -var-file=terraform.tfvars
```
