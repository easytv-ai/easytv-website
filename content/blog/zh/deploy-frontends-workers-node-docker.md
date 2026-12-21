---
title: EasyTV 的前端怎么部署到 Cloudflare Workers、Node 主机或 Docker？
description: EasyTV 的三个前端都是 Nuxt 应用，同一份代码有三种部署方式：仓库默认的 Cloudflare Workers、换一个 Nitro 预设跑在 Node 主机上，或直接拉 GHCR 镜像。本文给出每种方式的命令、要填的变量和各自的限制。
category: selfhost
tags: [自部署, 前端部署, Cloudflare Workers, Docker]
date: 2026-12-21
updated: 2026-12-21
---

EasyTV 的三个前端（创作台 easytv-web、运营后台 easytv-manage、代理商后台 easytv-partner）都是 Nuxt 应用，部署方式有三种：仓库默认的 Cloudflare Workers，换一个 Nitro 预设跑在 Node 主机上，或者直接拉 GHCR 上的镜像。三种方式跑的是同一份代码，区别在于谁来构建、地址类变量在什么时候生效。

本文假设后端 easytv-api 已经跑起来，并且有一个浏览器能访问到的地址。后端还没部署的话，先看 [Docker 快速开始](/blog/self-host-docker-quickstart)。

## 关键要点

- 三个前端的 Nitro 预设默认都是 `cloudflare_module`，`pnpm deploy` 等于先构建再执行 `wrangler deploy`。
- 用 `NITRO_PRESET=node-server pnpm build` 构建后，`node .output/server/index.mjs` 就能在任意 Node 主机上启动。
- 每次推送 `master` 和每个版本标签都会向 GHCR 发布 `linux/amd64` 与 `linux/arm64` 镜像，`NUXT_PUBLIC_*` 变量在容器启动时读取。
- 所有 `NUXT_PUBLIC_*` 地址都是给浏览器用的，必须填浏览器能访问到的地址，不能填 Docker 内部的服务名。
- `NUXT_PUBLIC_*` 会出现在前端页面里，里面不能放任何密钥。

## 先选一种方式

| 方式 | 谁来构建 | 地址变量在哪里填 | 适合 |
| --- | --- | --- | --- |
| Cloudflare Workers | 你自己，`pnpm deploy` | 构建前写进 `.env.production` | 已经在用 Cloudflare，不想管服务器 |
| Node 主机 | 你自己，`pnpm build` | 构建前写进 `.env.production`，启动时也可以用环境变量覆盖 | 有自己的机器，改了代码要自己出包 |
| Docker 镜像 | 不用构建，直接拉镜像 | 容器的环境变量 | 没改前端代码，想尽快跑起来。改过代码时官方镜像里没有你的改动 |

三个应用各自的端口和变量：

| 应用 | 默认端口 | 主要地址变量 |
| --- | --- | --- |
| easytv-web | 3005 | `NUXT_PUBLIC_API_BASE_URL`、`NUXT_PUBLIC_SITE_URL`、`NUXT_PUBLIC_MANAGE_URL`、`NUXT_PUBLIC_MEDIA_HOSTS` |
| easytv-manage | 3006 | `NUXT_PUBLIC_API_BASE_URL`、`NUXT_PUBLIC_STUDIO_URL`、`NUXT_PUBLIC_PARTNER_URL` |
| easytv-partner | 3010 | `NUXT_PUBLIC_API_BASE_URL`、`NUXT_PUBLIC_STUDIO_URL` |

完整的变量清单和含义写在各仓库的 `.env.example` 里。缺省值全部指向 `localhost`，线上部署必须改掉。

## 方式一：Cloudflare Workers

这是仓库的默认方式，三个仓库的步骤一样：

```bash
pnpm install
cp .env.example .env.production   # 填生产值
pnpm deploy
```

`pnpm deploy` 做两件事：用 `.env.production` 构建，再执行 `wrangler deploy`。Worker 的名字、静态资源目录和 `nodejs_compat` 兼容标志写在各仓库的 `wrangler.jsonc` 里。

需要注意：

- 要有自己的 Cloudflare 账号，并且本机的 wrangler 已经登录。
- `wrangler.jsonc` 里没有写域名路由，自定义域名要你自己在 Cloudflare 上绑定。
- 构建需要 Node.js 22.5 以上和 pnpm 10 以上。

## 方式二：Node 主机

换一个 Nitro 预设构建，产物就是一个普通的 Node 服务：

```bash
cp .env.example .env.production   # 填生产值
NITRO_PRESET=node-server pnpm build
node .output/server/index.mjs
```

运行时只需要 `.output` 目录。监听地址和端口用 `HOST`、`PORT` 两个环境变量指定，镜像里用的是 `0.0.0.0` 和上表的端口。

进程守护、HTTPS 和反向代理要自己配，写法见 [生产部署](/docs/deploy)。

## 方式三：Docker 镜像

三个镜像都在 GHCR 上，以创作台为例：

```bash
docker run -d -p 3005:3005 \
  -e NUXT_PUBLIC_API_BASE_URL=https://api.example.com \
  -e NUXT_PUBLIC_SITE_URL=https://studio.example.com \
  ghcr.io/easytv-ai/easytv-web:latest
```

运营后台和代理商后台把镜像名换成 `easytv-manage`、`easytv-partner`，端口换成 3006、3010，变量按上表填。

想一次拉起整套服务，用 easytv-api 仓库里的 `docker-compose.yml`：

```bash
docker compose --profile full up -d
```

`full` 这个 profile 会在 API、MySQL、Redis 之外再拉起三个前端。这时前端地址通过 `.env` 里的 `PUBLIC_API_URL`、`PUBLIC_STUDIO_URL`、`PUBLIC_PARTNER_URL` 传入，缺省值假设所有服务都在 `localhost`。部署在服务器上时要改成浏览器真实能打开的地址，不能写成 `http://api:8383` 这样的 Compose 服务名。

## 两个后台为什么多了一个 /config.js

运营后台和代理商后台的页面是预渲染的，HTML 里带的是构建时的地址。为了让同一个镜像能指向任何人的后端，它们多做了一步：

1. Node 服务按容器自己的 `NUXT_PUBLIC_*` 环境变量应答 `/config.js`。
2. 每个页面在应用启动前先加载这段脚本。
3. 一个最先执行的插件把这些值写进前端的运行时配置。

由此有两条限制：

- 地址必须以 `http://` 或 `https://` 开头，否则会被忽略，继续用构建时的默认值。
- 用 `pnpm generate` 做纯静态托管时没有 `/config.js`，用的就是构建时的值，地址要在构建前写进 `.env.production`。

## 什么情况下要多留意

- **运营后台不要直接对公网开放。** 它能调整积分、改价格和处理退款，至少加 IP 允许名单或放在 VPN 后面。
- **对象存储没有配置跨域时**，创作台的裁切和抽帧读不到画面像素，要把桶的域名填进 `NUXT_PUBLIC_MEDIA_HOSTS`，改走创作台服务端的媒体代理。所以创作台不适合当成纯静态站点托管。
- **部署的是修改版时**，把 `NUXT_PUBLIC_REPO_URL` 指向你自己的仓库。它是创作台侧栏“开源”链接的地址，留空会隐藏这个链接。AGPL-3.0 下的义务见 [AGPL-3.0 能商用吗](/blog/agpl-commercial-use)。

## 常见问题

### 三个前端必须用同一种方式部署吗？

不必须。三个应用互相独立，只通过各自的地址变量指向同一个 API 和彼此的入口，可以混用，比如创作台放在 Cloudflare Workers，两个后台用 Docker 放在内网。

### 前端和 API 不在同一个域名下可以吗？

可以。鉴权走请求头而不是 Cookie，API 的跨域设置允许不同来源访问，三端和 API 各用一个子域是文档推荐的拆法。

### 改了 API 地址，要重新构建吗？

看部署方式。用 Docker 镜像时改容器的环境变量后重启容器即可；按仓库流程部署到 Cloudflare Workers 时，地址在构建前写进 `.env.production`，改完要重新执行 `pnpm deploy`。

## 小结

没改前端代码，就用 GHCR 镜像或 Compose 的 `full` profile；改了代码，就用 `pnpm deploy` 上 Cloudflare Workers，或换成 `node-server` 预设跑在自己的机器上。无论哪种方式，先把 `NUXT_PUBLIC_*` 填成浏览器能访问到的地址。上线前的其它检查项见 [生产部署清单](/blog/production-deployment-checklist)。
