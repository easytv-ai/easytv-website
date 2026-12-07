---
title: What should you check before taking EasyTV to production? A deployment checklist
description: Turning a local EasyTV install into a public service takes six groups of checks. Secrets and the debug switch, domains and reverse proxy, object storage, sign-in codes, payment callbacks, and admin access, each with its variable or console location.
category: selfhost
tags: [self-hosting, production, checklist]
date: 2026-12-07
updated: 2026-12-07
---

Six groups of checks stand between a local install and a public one: secrets and the debug switch, domains and reverse proxy, object storage, sign-in codes, payment callbacks, and admin access. The Docker Compose defaults are meant for a trial on your own machine. Default passwords, local-disk storage and verification codes printed to the log should not reach the public internet.

This checklist assumes you have already produced one clip locally by following the [Docker quickstart](/blog/self-host-docker-quickstart), and that you have domains and certificates ready.

## Key points

- `ROOT_PASSWORD`, `CRYPTO_SECRET` and both MySQL passwords must be replaced. The Compose defaults are public.
- When `CRYPTO_SECRET` is shorter than 16 characters, the API refuses to start outside debug mode. Use a random string of 32 characters or more.
- In production the model gateway must be able to download your assets from a public address, or image-to-video fails.
- Payment callback URLs are built from `ServerAddress` under Site in the admin console. It must be the https root of the API.
- The admin console should not be open to the whole internet. Put it behind an IP allowlist or a VPN at minimum.

## Group 1: secrets, passwords and the debug switch

| Check | Where | Requirement |
| --- | --- | --- |
| Administrator password | `ROOT_PASSWORD` | Use a strong one. It is only read to create the first account when no administrator exists |
| Signing secret | `CRYPTO_SECRET` | Generate with `openssl rand -hex 32`. Do not keep the sample value from `.env.example` |
| Database passwords | `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD` | Defaults are `change-me-easytv` and `change-me-root`. Change both |
| Debug mode | `DEBUG` | Keep it `false`. When on, it prints verbose logs and SQL |

`CRYPTO_SECRET` signs verification codes and tokens. In debug mode a missing secret only triggers a fallback and a warning, so turning `DEBUG` off is also what makes this check enforce itself.

## Group 2: domains, reverse proxy and frontend addresses

Split the four processes across subdomains that share one API:

| Service | Example | Related setting |
| --- | --- | --- |
| easytv-api | `https://api.example.com` | `NUXT_PUBLIC_API_BASE_URL` in all three frontends |
| easytv-web | `https://studio.example.com` | `NUXT_PUBLIC_SITE_URL`, plus the studio address under Site in the admin console |
| easytv-manage | `https://admin.example.com` | The admin console itself. Do not expose it directly |
| easytv-partner | `https://partner.example.com` | `NUXT_PUBLIC_PARTNER_URL` in the admin console |

Authentication travels in a request header, not a cookie, so the frontends and the API can live on different domains.

Generation and upload requests are slow and large. Raise two reverse proxy defaults:

```nginx
client_max_body_size 512m;
proxy_read_timeout 300s;
proxy_send_timeout 300s;
```

The studio's `NUXT_PUBLIC_*` variables are baked into the frontend bundle, so no secret belongs there. With Compose, set `PUBLIC_API_URL` and `PUBLIC_STUDIO_URL` to addresses a browser can actually open.

## Group 3: storage the gateway can reach

Storage defaults to local disk. For image-to-video and reference-image generation, the gateway has to fetch the asset over HTTP, and it cannot reach a local address. You have three options:

1. **Alibaba Cloud OSS**: set `OSS_BUCKET` and the related environment variables. Once set, nothing is written to the local directory. Use a sub-account whose key can only read and write the target bucket.
2. **Qiniu**: fill it in under System → Gateway and storage in the admin console. It applies immediately, with no restart.
3. **Stay on local disk**: serve `/upload/` through Nginx and set `UploadBaseUrl` in the admin console to a public address. Suitable for a single machine only.

If the bucket has no CORS rules, cropping and frame extraction in the studio cannot read pixels. Add the bucket domain to the studio's `NUXT_PUBLIC_MEDIA_HOSTS` so requests go through the server-side proxy. See [object storage](/docs/storage) for details.

## Group 4: sign-in, payments and the admin entrance

- **Verification codes.** In `.env.example`, `EMAIL_VERIFICATION_ENABLED` is `false` and codes are printed to the API log, which is convenient for development. Before launch, configure SMTP or SMS and turn the switch on.
- **Payments.** Under System → Site, set `ServerAddress` to the https root of the API with no trailing slash, then enter merchant details under System → Payment. In the WeChat Pay and Alipay merchant consoles, point the notification URLs to `/wechat/webhook` and `/alipay/webhook`.
- **Models and pricing.** After connecting the gateway, import pricing. A model without a price cannot be used in the studio. See [connecting a gateway](/docs/gateway).
- **Admin console.** Add an IP allowlist or a VPN. It can adjust credits, change prices and process refunds.
- **Legal pages.** Review the legal text under `/legal/*` against your own operating entity and local law.

## Where this checklist stops

- **Multiple nodes.** Several API processes must share one MySQL and should have Redis. Without it, rate limits and verification codes live in process memory and each node counts on its own. Storage must be object storage, not each node's disk. Jobs can be routed by label with `WORKER_TAG`.
- **Backups, monitoring and alerting.** The repositories do not ship a ready-made setup. Build it on your own infrastructure, covering MySQL and the upload directory at least.
- **Compliance.** Site registration, content moderation and payment licensing vary by region and are outside the scope of this post.

## FAQ

### What happens if I leave CRYPTO_SECRET unchanged?

Outside debug mode, the API refuses to start when it is unset or shorter than 16 characters. With the sample value it does start, but logs a warning, because that value is public and anyone could use it to forge signatures.

### Does a single-machine deployment need object storage?

Not necessarily. A single machine can stay on local disk as long as Nginx serves `/upload/` and `UploadBaseUrl` is set. Move to OSS or Qiniu when you need a CDN or more than one node.

### Payment callbacks return 404 or fail signature checks. What do I check first?

Check `ServerAddress` first. It must be the https root of the API, and the notification URLs in the merchant consoles must point to `/wechat/webhook` or `/alipay/webhook`.

### Do all of these changes need a restart?

No. Environment variables are read at process start, so they need one. Gateway, storage, payment and site settings under System in the admin console are hot-reloaded and apply as soon as you save.

## Summary

Replace the default passwords and secrets, move storage to an address the gateway can reach, point verification codes and payment callbacks at real channels, and keep the admin console off the open internet. That is what turns a trial setup into a public one. The original item-by-item list is in [production deployment](/docs/deploy).
