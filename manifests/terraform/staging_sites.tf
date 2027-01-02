# ============================================================
# staging 静态站点四套（site / lite / studio / docs），只在 environment=staging 建。
#
# 说明：
#   - count = var.environment == "staging" ? 1 : 0，prod state 不出现这些资源，
#     staging 不碰 prod 桶、CDN 与 DNS。
#   - 域名由 var.base_domain 派生（staging 传 quanttidetech.com）：
#     class.<base_domain> / lite.class.<base_domain> /
#     studio.class.<base_domain> / docs.class.<base_domain>。
#   - 桶私有，CDN 走私有回源鉴权（l2_oss_key：private_oss_auth=on），根路径
#     改写直接回源 /index.html，https_force 在证书手工绑定后打开。
#   - 证书：terraform 不管理证书内容（避免私钥入库），手工绑定 CDN。
#   - 前置：基域已完成 ICP 备案。
# ============================================================

# ── site：class.<base_domain> ───────────────────────────────

resource "alicloud_oss_bucket" "staging_site" {
  count  = var.environment == "staging" ? 1 : 0
  bucket = var.oss_site_bucket

  tags = {
    App         = "qtclass-site"
    Environment = var.environment
  }

  website {
    index_document = "index.html"
    error_document = "index.html"
  }
}

resource "alicloud_cdn_domain_new" "staging_site" {
  count       = var.environment == "staging" ? 1 : 0
  domain_name = "class.${var.base_domain}"
  cdn_type    = "web"

  sources {
    content  = "${var.oss_site_bucket}.${var.oss_endpoint}"
    type     = "oss"
    port     = 80
    priority = 20
  }
}

resource "alicloud_cdn_domain_config" "staging_site_private_back" {
  count         = var.environment == "staging" ? 1 : 0
  domain_name   = alicloud_cdn_domain_new.staging_site[0].domain_name
  function_name = "l2_oss_key"
  function_args {
    arg_name  = "private_oss_auth"
    arg_value = "on"
  }
}

resource "alicloud_cdn_domain_config" "staging_site_root_rewrite" {
  count         = var.environment == "staging" ? 1 : 0
  domain_name   = alicloud_cdn_domain_new.staging_site[0].domain_name
  function_name = "back_to_origin_url_rewrite"
  function_args {
    arg_name  = "source_url"
    arg_value = "^/$"
  }
  function_args {
    arg_name  = "target_url"
    arg_value = "/index.html"
  }
  function_args {
    arg_name  = "flag"
    arg_value = "break"
  }
}

resource "alicloud_cdn_domain_config" "staging_site_https_force" {
  count         = var.environment == "staging" ? 1 : 0
  domain_name   = alicloud_cdn_domain_new.staging_site[0].domain_name
  function_name = "https_force"
  function_args {
    arg_name  = "enable"
    arg_value = "on"
  }
}

resource "alicloud_alidns_record" "staging_site" {
  count       = var.environment == "staging" ? 1 : 0
  domain_name = var.base_domain
  rr          = "class"
  type        = "CNAME"
  value       = alicloud_cdn_domain_new.staging_site[0].cname
  ttl         = 600
}

# ── lite：lite.class.<base_domain> ──────────────────────────

resource "alicloud_oss_bucket" "staging_lite" {
  count  = var.environment == "staging" ? 1 : 0
  bucket = var.oss_lite_bucket

  tags = {
    App         = "qtclass-lite"
    Environment = var.environment
  }

  website {
    index_document = "index.html"
    error_document = "index.html"
  }
}

resource "alicloud_cdn_domain_new" "staging_lite" {
  count       = var.environment == "staging" ? 1 : 0
  domain_name = "lite.class.${var.base_domain}"
  cdn_type    = "web"

  sources {
    content  = "${var.oss_lite_bucket}.${var.oss_endpoint}"
    type     = "oss"
    port     = 80
    priority = 20
  }
}

resource "alicloud_cdn_domain_config" "staging_lite_private_back" {
  count         = var.environment == "staging" ? 1 : 0
  domain_name   = alicloud_cdn_domain_new.staging_lite[0].domain_name
  function_name = "l2_oss_key"
  function_args {
    arg_name  = "private_oss_auth"
    arg_value = "on"
  }
}

resource "alicloud_cdn_domain_config" "staging_lite_root_rewrite" {
  count         = var.environment == "staging" ? 1 : 0
  domain_name   = alicloud_cdn_domain_new.staging_lite[0].domain_name
  function_name = "back_to_origin_url_rewrite"
  function_args {
    arg_name  = "source_url"
    arg_value = "^/$"
  }
  function_args {
    arg_name  = "target_url"
    arg_value = "/index.html"
  }
  function_args {
    arg_name  = "flag"
    arg_value = "break"
  }
}

resource "alicloud_cdn_domain_config" "staging_lite_https_force" {
  count         = var.environment == "staging" ? 1 : 0
  domain_name   = alicloud_cdn_domain_new.staging_lite[0].domain_name
  function_name = "https_force"
  function_args {
    arg_name  = "enable"
    arg_value = "on"
  }
}

resource "alicloud_alidns_record" "staging_lite" {
  count       = var.environment == "staging" ? 1 : 0
  domain_name = var.base_domain
  rr          = "lite.class"
  type        = "CNAME"
  value       = alicloud_cdn_domain_new.staging_lite[0].cname
  ttl         = 600
}

# ── studio：studio.class.<base_domain> ──────────────────────

resource "alicloud_oss_bucket" "staging_studio" {
  count  = var.environment == "staging" ? 1 : 0
  bucket = var.oss_studio_bucket

  tags = {
    App         = "qtclass-studio"
    Environment = var.environment
  }

  website {
    index_document = "index.html"
    error_document = "index.html"
  }
}

resource "alicloud_cdn_domain_new" "staging_studio" {
  count       = var.environment == "staging" ? 1 : 0
  domain_name = "studio.class.${var.base_domain}"
  cdn_type    = "web"

  sources {
    content  = "${var.oss_studio_bucket}.${var.oss_endpoint}"
    type     = "oss"
    port     = 80
    priority = 20
  }
}

resource "alicloud_cdn_domain_config" "staging_studio_private_back" {
  count         = var.environment == "staging" ? 1 : 0
  domain_name   = alicloud_cdn_domain_new.staging_studio[0].domain_name
  function_name = "l2_oss_key"
  function_args {
    arg_name  = "private_oss_auth"
    arg_value = "on"
  }
}

resource "alicloud_cdn_domain_config" "staging_studio_root_rewrite" {
  count         = var.environment == "staging" ? 1 : 0
  domain_name   = alicloud_cdn_domain_new.staging_studio[0].domain_name
  function_name = "back_to_origin_url_rewrite"
  function_args {
    arg_name  = "source_url"
    arg_value = "^/$"
  }
  function_args {
    arg_name  = "target_url"
    arg_value = "/index.html"
  }
  function_args {
    arg_name  = "flag"
    arg_value = "break"
  }
}

resource "alicloud_cdn_domain_config" "staging_studio_https_force" {
  count         = var.environment == "staging" ? 1 : 0
  domain_name   = alicloud_cdn_domain_new.staging_studio[0].domain_name
  function_name = "https_force"
  function_args {
    arg_name  = "enable"
    arg_value = "on"
  }
}

resource "alicloud_alidns_record" "staging_studio" {
  count       = var.environment == "staging" ? 1 : 0
  domain_name = var.base_domain
  rr          = "studio.class"
  type        = "CNAME"
  value       = alicloud_cdn_domain_new.staging_studio[0].cname
  ttl         = 600
}

# ── docs：docs.class.<base_domain> ──────────────────────────

resource "alicloud_oss_bucket" "staging_docs" {
  count  = var.environment == "staging" ? 1 : 0
  bucket = var.oss_docs_bucket

  tags = {
    App         = "qtclass-docs"
    Environment = var.environment
  }

  website {
    index_document = "index.html"
    error_document = "index.html"
  }
}

resource "alicloud_cdn_domain_new" "staging_docs" {
  count       = var.environment == "staging" ? 1 : 0
  domain_name = "docs.class.${var.base_domain}"
  cdn_type    = "web"

  sources {
    content  = "${var.oss_docs_bucket}.${var.oss_endpoint}"
    type     = "oss"
    port     = 80
    priority = 20
  }
}

resource "alicloud_cdn_domain_config" "staging_docs_private_back" {
  count         = var.environment == "staging" ? 1 : 0
  domain_name   = alicloud_cdn_domain_new.staging_docs[0].domain_name
  function_name = "l2_oss_key"
  function_args {
    arg_name  = "private_oss_auth"
    arg_value = "on"
  }
}

resource "alicloud_cdn_domain_config" "staging_docs_root_rewrite" {
  count         = var.environment == "staging" ? 1 : 0
  domain_name   = alicloud_cdn_domain_new.staging_docs[0].domain_name
  function_name = "back_to_origin_url_rewrite"
  function_args {
    arg_name  = "source_url"
    arg_value = "^/$"
  }
  function_args {
    arg_name  = "target_url"
    arg_value = "/index.html"
  }
  function_args {
    arg_name  = "flag"
    arg_value = "break"
  }
}

resource "alicloud_cdn_domain_config" "staging_docs_https_force" {
  count         = var.environment == "staging" ? 1 : 0
  domain_name   = alicloud_cdn_domain_new.staging_docs[0].domain_name
  function_name = "https_force"
  function_args {
    arg_name  = "enable"
    arg_value = "on"
  }
}

resource "alicloud_alidns_record" "staging_docs" {
  count       = var.environment == "staging" ? 1 : 0
  domain_name = var.base_domain
  rr          = "docs.class"
  type        = "CNAME"
  value       = alicloud_cdn_domain_new.staging_docs[0].cname
  ttl         = 600
}
