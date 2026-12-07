---
title: EasyTV 上线前要检查哪些配置？一份生产部署清单
description: 把本机能跑的 EasyTV 变成对外服务，要过六组检查：密钥与调试开关、域名与反向代理、对象存储、登录验证码、支付回调、后台访问控制。每一项都给出对应的变量或后台位置。
category: selfhost
tags: [自部署, 生产部署, 上线清单]
date: 2026-12-07
updated: 2026-12-07
---

上线前要过六组检查：密钥与调试开关、域名与反向代理、对象存储、登录验证码、支付回调、后台访问控制。Docker Compose 的默认配置是为本机试用准备的，默认密码、本地磁盘存储和打在日志里的验证码都不能直接带到公网。

这份清单假设你已经按 [Docker 快速开始](/blog/self-host-docker-quickstart) 在本机跑通过一条成片，并且准备好了域名和证书。

## 关键要点

- `ROOT_PASSWORD`、`CRYPTO_SECRET` 和两个 MySQL 密码都必须换掉，Compose 里的默认值是公开的。
- `CRYPTO_SECRET` 短于 16 位时，非调试模式下 API 拒绝启动；建议用 32 位以上的随机串。
- 生产环境要让模型网关能通过公网地址下载素材，否则图生视频会失败。
- 支付回调地址由后台“站点”里的 `ServerAddress` 拼出来，必须是 API 的 https 根地址。
- 运营后台不应该对整个公网开放，至少加 IP 允许名单或放在 VPN 后面。

## 第一组：密钥、密码和调试开关

| 检查项 | 位置 | 要求 |
| --- | --- | --- |
| 管理员密码 | `ROOT_PASSWORD` | 换成强密码。它只在系统里还没有管理员时用来创建第一个账号 |
| 签名密钥 | `CRYPTO_SECRET` | `openssl rand -hex 32` 生成，不要沿用 `.env.example` 里的示例值 |
| 数据库密码 | `MYSQL_PASSWORD`、`MYSQL_ROOT_PASSWORD` | 默认值是 `change-me-easytv` 和 `change-me-root`，必须改 |
| 调试模式 | `DEBUG` | 保持 `false`。打开后会输出详细日志和 SQL |

`CRYPTO_SECRET` 用来签验证码和令牌。调试模式下它缺失时只会降级并打一条警告，所以生产环境把 `DEBUG` 关掉，也是为了让这道检查真正生效。

## 第二组：域名、反向代理和前端地址

建议把四个进程拆到不同子域，共用一个 API：

| 服务 | 例子 | 对应配置 |
| --- | --- | --- |
| easytv-api | `https://api.example.com` | 三个前端的 `NUXT_PUBLIC_API_BASE_URL` |
| easytv-web | `https://studio.example.com` | `NUXT_PUBLIC_SITE_URL`，以及后台“站点”里的创作台地址 |
| easytv-manage | `https://admin.example.com` | 后台自身，不要直接暴露 |
| easytv-partner | `https://partner.example.com` | 运营后台的 `NUXT_PUBLIC_PARTNER_URL` |

鉴权走请求头而不是 Cookie，所以前端和 API 不同域也能工作。

生成和上传的请求又慢又大，反向代理要放宽两个默认值：

```nginx
client_max_body_size 512m;
proxy_read_timeout 300s;
proxy_send_timeout 300s;
```

创作台的 `NUXT_PUBLIC_*` 变量会打进前端包，里面不能放任何密钥。用 Compose 部署时，`PUBLIC_API_URL` 和 `PUBLIC_STUDIO_URL` 要填浏览器真实能打开的地址。

## 第三组：存储要让网关够得着

默认存储是本地磁盘。图生视频和参考图生成时，网关要能用 HTTP 下载到素材，本机地址它访问不到。三种做法：

1. **阿里云 OSS**：配置 `OSS_BUCKET` 等环境变量，配了就不再写本地目录。访问密钥用只允许读写目标桶的子账号。
2. **七牛**：在后台“系统 → 网关与存储”里填，改完立即生效，不用重启。
3. **继续用本地磁盘**：用 Nginx 把 `/upload/` 对外提供，并把后台的 `UploadBaseUrl` 设成公网地址。只适合单机。

桶没有配置跨域时，创作台的裁切和抽帧读不到画面像素，要把桶的域名加进创作台的 `NUXT_PUBLIC_MEDIA_HOSTS`，改走服务端代理。细节见 [对象存储](/docs/storage)。

## 第四组：登录、支付和后台入口

- **验证码。** `.env.example` 里 `EMAIL_VERIFICATION_ENABLED` 是 `false`，验证码打印在 API 日志里，方便联调。上线前配好 SMTP 或短信，并把这个开关打开。
- **支付。** 在后台“系统 → 站点”把 `ServerAddress` 填成 API 的 https 根地址，末尾不带斜杠；再到“系统 → 支付”配置商户信息。微信和支付宝商户平台里的通知地址分别指向 `/wechat/webhook` 和 `/alipay/webhook`。
- **模型与定价。** 网关接通后要导入定价，没有定价的模型在创作台不能生成。见 [对接网关](/docs/gateway)。
- **运营后台。** 加 IP 允许名单或 VPN。它能调整积分、改价格和处理退款。
- **协议文案。** `/legal/*` 下的协议文案要按你的运营主体和当地法律重新审一遍。

## 什么情况下这份清单不够

- **多节点。** 多个 API 进程要共享同一个 MySQL，并且配置 Redis：不配时限流和验证码存在进程内存里，各节点会各算各的。存储必须用对象存储，不能用各节点的本地磁盘。作业可以用 `WORKER_TAG` 按标签分流。
- **备份、监控和告警。** 仓库不提供现成方案，需要你按自己的基础设施来做，至少覆盖 MySQL 和上传目录。
- **合规。** 备案、内容审核和支付资质因地区而异，不在本文范围内。

## 常见问题

### 不改 CRYPTO_SECRET 会怎样？

非调试模式下，未设置或短于 16 位时 API 会拒绝启动。沿用示例值能启动，但日志会给出警告，因为这个值是公开的，任何人都可以用它伪造签名。

### 单机部署一定要上对象存储吗？

不一定。单机可以继续用本地磁盘，只要用 Nginx 把 `/upload/` 对外提供并设置 `UploadBaseUrl`。需要 CDN 或多节点时再换成 OSS 或七牛。

### 支付回调返回 404 或签名失败，先查什么？

先查 `ServerAddress`。它必须是 API 的 https 根地址，并且商户平台里填的通知地址要指向 `/wechat/webhook` 或 `/alipay/webhook`。

### 改这些配置都要重启吗？

不都要。环境变量在进程启动时读取，改完要重启；后台“系统”里的网关、存储、支付和站点设置是热更新的，保存后立即生效。

## 小结

上线前把默认密码和密钥换掉，把存储换成网关够得着的地址，把验证码和支付回调指到真实渠道，再把运营后台藏到内网，本机试用的配置才算变成能对外的配置。逐项对照的原始清单在 [生产部署](/docs/deploy)。
