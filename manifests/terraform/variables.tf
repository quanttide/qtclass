variable "region" {
  description = "阿里云地域"
  type        = string
  default     = "cn-hangzhou"
}

variable "project" {
  description = "项目名（资源命名前缀）"
  type        = string
  default     = "qtclass"
}

variable "environment" {
  description = "环境：prod / staging"
  type        = string
  default     = "prod"
}

variable "base_domain" {
  description = "服务域名根域：prod 默认 quanttide.com，staging 传 quanttidetech.com"
  type        = string
  default     = "quanttide.com"
}

variable "oss_endpoint" {
  description = "阿里云 OSS Endpoint（静态站点桶回源源站）"
  type        = string
  default     = "oss-cn-hangzhou.aliyuncs.com"
}

variable "oss_site_bucket" {
  description = "展示站 site 桶名（OSS 全局唯一；prod 默认 qtclass-site，staging 用独立新桶）"
  type        = string
  default     = "qtclass-site"
}

variable "oss_lite_bucket" {
  description = "学员站 lite 桶名（OSS 全局唯一；prod 默认 qtclass-lite，staging 用独立新桶）"
  type        = string
  default     = "qtclass-lite"
}

variable "oss_studio_bucket" {
  description = "工作台 studio 桶名（OSS 全局唯一；prod 默认 qtclass-studio，staging 用独立新桶）"
  type        = string
  default     = "qtclass-studio"
}

variable "oss_docs_bucket" {
  description = "文档站 docs 桶名（OSS 全局唯一；prod 默认 qtclass-docs，staging 用独立新桶）"
  type        = string
  default     = "qtclass-docs"
}

variable "image" {
  description = "FC 容器镜像（ACR 地址）。由 CI 注入"
  type        = string
}

variable "api_base_url" {
  description = "对外 API 网关基址（QTCLASS_API_BASE_URL）：派生身份云 / 课程云"
  type        = string
  default     = "https://api.quanttide.com"
}

variable "learn_api_base_url" {
  description = "学习云服务间回源基址（QTCLASS_LEARN_API_BASE_URL）：生产直连学习云 FC，绕过公网网关逐条路由；留空退回 <api_base_url>/qtcloud-learn"
  type        = string
  default     = "https://qtcloudarn-prod-eqphqlhpoh.cn-hangzhou.fcapp.run"
}

variable "qtcloud_pay_api_base" {
  description = "支付云基址（QTCLOUD_PAY_API_BASE）；留空则支付代理不可用，既有接口不受影响"
  type        = string
  default     = ""
}

variable "qtcloud_auth_client_id" {
  description = "qtcloud-auth 服务账号 client_id（QTCLOUD_AUTH_CLIENT_ID）；与 client_secret 同时配置才启用支付代理"
  type        = string
  default     = ""
}

variable "qtcloud_auth_client_secret" {
  description = "qtcloud-auth 服务账号 client_secret（QTCLOUD_AUTH_CLIENT_SECRET），用于 client_credentials 换取服务 JWT；留空则支付代理不可用"
  type        = string
  sensitive   = true
  default     = ""
}

variable "fc_memory" {
  description = "FC 函数内存（MB）"
  type        = number
  default     = 512
}

variable "fc_timeout" {
  description = "FC 函数超时（秒）"
  type        = number
  default     = 60
}
