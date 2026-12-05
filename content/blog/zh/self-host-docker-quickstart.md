---
title: 用 Docker 自部署 EasyTV 需要几步？
description: 从空机器到出第一条成片的完整顺序：用 Docker Compose 拉起后端和前端、登录运营后台、接通模型网关并导入定价、给账号加积分、跑一条一句话成片。
category: selfhost
tags: [Docker, 自部署, 快速开始]
date: 2026-12-05
updated: 2026-12-05
---

四步：用 Docker Compose 拉起整套服务，登录运营后台接通模型网关，给账号加积分，在创作台跑一条一句话成片。机器上有 Docker 并且手里有一个可用的网关令牌时，整个过程可以在十几分钟内完成。

开始之前要清楚一个前提：EasyTV 不自带模型。文本、图像、视频、语音请求都转发到你配置的 OpenAI 兼容网关。没有网关，页面能打开，但生成跑不起来。

## 关键要点

- 需要 Docker 24 及以上版本和 Compose v2。
- 必须修改的环境变量只有两个：`ROOT_PASSWORD` 和 `CRYPTO_SECRET`。
- `docker compose up -d` 只启动 API、MySQL 和 Redis；加上 `--profile full` 才会连创作台和运营后台一起启动。
- 默认端口：API 8383，创作台 3005，运营后台 3006。
- 没有定价的模型不能在创作台生成，所以接通网关后必须导入定价。

## 第一步：拉起服务

```bash
git clone https://github.com/easytv-ai/easytv-api.git
cd easytv-api
cp .env.example .env
```

编辑 `.env`，至少改两项：

- `ROOT_PASSWORD`：第一个管理员的密码，用户名默认是 `admin`。系统里没有管理员又没设这个变量时，API 会拒绝启动。
- `CRYPTO_SECRET`：签名用的密钥，用 `openssl rand -hex 32` 生成。

然后启动并检查：

```bash
docker compose --profile full up -d
curl http://localhost:8383/healthz
```

Compose 会拉取预构建镜像，启动 MySQL 8.4、Redis 7、API、创作台和运营后台。首次启动自动建表并创建管理员。镜像同时提供 amd64 和 arm64。

## 第二步：接通网关并导入定价

打开 `http://localhost:3006`，用 `admin` 和你设的密码登录，在“系统”里按顺序配置：

1. **站点**：创作台公开地址填 `http://localhost:3005`，邀请链接和支付回调都用它。
2. **网关**：填网关的 Base URL 和 Key，拉取模型清单，把要用的模型导入定价。
3. **模型定价**：核对文本、图像、视频的积分单价。

这些设置改完立刻生效，不需要重启。网关部分的细节见 [怎么把 OpenAI 兼容网关接到 EasyTV](/blog/connect-openai-compatible-gateway)。

## 第三步：加积分，跑第一条成片

生成要扣积分。在运营后台的用户列表里找到 `admin`，用“调整积分”发一笔测试额度。

然后打开 `http://localhost:3005/create`，用同一个账号登录：输入一句话，选时长，生成策划案，核对后建画布，逐层生成，最后合成。

## 需要注意的地方

- **从别的机器访问时要改地址。** 在 `.env` 里把 `PUBLIC_API_URL` 和 `PUBLIC_STUDIO_URL` 改成浏览器真实能打开的地址。API 地址会打进前端包，填容器内部的主机名浏览器访问不到。
- **图生视频需要网关能下载到素材。** 默认存储是本地磁盘，网关访问不到时图生视频会失败，文生视频一般不受影响。处理办法见 [自部署后图生视频失败怎么办](/blog/image-to-video-needs-public-url)。
- **这套配置只适合本机试用。** 对外提供服务前要改掉默认的数据库密码、换对象存储、配置域名与反向代理，清单见 [生产部署](/docs/deploy)。
- **渠道后台不在 Compose 里。** easytv-partner 需要单独部署，见 [渠道后台](/docs/partner)。

## 常见问题

### 创作台能打开，但点生成没反应或一直失败？

通常是网关没配，或者模型没有导入定价。先确认运营后台里网关已保存、要用的模型在“模型定价”里有单价。

### 启动时报没有管理员？

`ROOT_PASSWORD` 没有设置。系统里没有管理员时，API 会拒绝启动。

### 可以只部署后端，前端自己改吗？

可以。不带 `--profile full` 就只启动 API、MySQL 和 Redis，前端按 [源码运行](/docs/install-source) 自己起。

### 登录时收不到验证码怎么办？

开发环境可以关闭邮件发送，验证码会打印在 API 日志里。生产环境需要配置 SMTP 或短信。

## 小结

本机试用只需要 Docker、两个环境变量和一个网关令牌。跑通之后，下一步是按 [生产部署](/docs/deploy) 的清单把存储、域名和密码换成正式配置。
