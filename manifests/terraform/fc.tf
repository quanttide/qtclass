# ============================================================
# provider（qtclass 学员端集成层）—— 阿里云 FC 3.0 容器部署
# 内容事实源在 OSS 桶 qtclass-provider，按云分组 course/ learn/ crowd/（运行时读取，
# 60 秒缓存，不进镜像）；身份校验上游只有 qtcloud-auth（QTCLASS_API_BASE_URL 派生）。
# 唯一写入面是报名记录：同落 OSS 数据桶 qtclass-provider（见 oss.tf），一条报名一个
# 对象（learn/enrollments/{班}/{sub}）；驱动与桶名由 QTCLASS_STORE_DRIVER / QTCLASS_STORE_PATH 注入。
# ============================================================

# FC 默认角色：允许 FC 服务挂载弹性网卡访问 VPC（应用级）
resource "alicloud_ram_role" "fc" {
  role_name = "${local.app_name_prefix}-fc"
  assume_role_policy_document = jsonencode({
    Statement = [{
      Action    = "sts:AssumeRole"
      Effect    = "Allow"
      Principal = { Service = ["fc.aliyuncs.com"] }
    }]
    Version = "1"
  })
  description = "Function Compute 默认角色（qtclass）"
}

resource "alicloud_ram_role_policy_attachment" "fc_vpc" {
  policy_name = "AliyunECSNetworkInterfaceManagementAccess"
  policy_type = "System"
  role_name   = alicloud_ram_role.fc.role_name
}

resource "alicloud_fcv3_function" "this" {
  function_name   = local.app_name_prefix
  description     = "qtclass 数据面（仓内自持内容 + 身份转发 qtcloud-auth）"
  runtime         = "custom-container"
  handler         = "index.handler"
  cpu             = 0.5
  memory_size     = var.fc_memory
  disk_size       = 512
  timeout         = var.fc_timeout
  internet_access = true
  role            = alicloud_ram_role.fc.arn

  custom_container_config {
    image = var.image
    port  = 8080
  }

  environment_variables = {
    QTCLASS_API_BASE_URL = var.api_base_url
    # 报名记录持久化：oss 驱动 + 数据桶（oss.tf）；凭证由 FC 角色注入（ALIBABA_CLOUD_*）
    QTCLASS_STORE_DRIVER = "oss"
    QTCLASS_STORE_PATH   = alicloud_oss_bucket.provider.bucket
    QTCLASS_OSS_ENDPOINT = "https://oss-${var.region}.aliyuncs.com"
    # 内容事实源：同桶按云分组（course/ learn/ crowd/，改内容只传 OSS，不发版）
    QTCLASS_CONTENT_BUCKET = alicloud_oss_bucket.provider.bucket
  }

  tags = {
    project     = var.project
    environment = var.environment
  }
}

resource "alicloud_fcv3_trigger" "http" {
  function_name = alicloud_fcv3_function.this.function_name
  trigger_name  = "http"
  trigger_type  = "http"
  qualifier     = "LATEST"
  trigger_config = jsonencode({
    authType = "anonymous"
    methods  = ["GET", "POST", "PUT", "DELETE", "HEAD", "OPTIONS"]
  })
}
