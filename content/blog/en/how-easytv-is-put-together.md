---
title: How is EasyTV put together? Three frontends, one backend and a model gateway
description: The overall structure of EasyTV. The studio, admin console and partner console share one Go backend, model requests are forwarded to an OpenAI-compatible gateway, and this post covers authentication, runtime configuration and multi-node deployment.
category: engineering
tags: [architecture, Go, Nuxt, multi-node]
date: 2026-12-05
updated: 2026-12-05
---

All three frontends talk to the same backend, and the backend forwards model requests to one OpenAI-compatible gateway. EasyTV handles the creative workflow, billing and operations itself and does not integrate any model vendor directly.

This layering has two consequences. Switching models happens on the gateway side, with no EasyTV code change. And the three frontends can be deployed on different domains, independent of one another.

## Key points

- The backend, easytv-api, is written in Go with Gin. Data lives in MySQL, and Redis is used for rate limiting and verification codes.
- All three frontends are Nuxt apps: the studio easytv-web, the admin console easytv-manage and the partner console easytv-partner.
- Authentication uses request headers, not cookies, so the frontends can be deployed cross-origin.
- The gateway address, payments, site name and similar values live in a backend settings table and take effect as soon as they are changed in the admin console.
- Several backend nodes split generation, compositing and media jobs with `WORKER_TAG`.

## Overall structure

```text
easytv-web      ──┐
easytv-manage   ──┼──▶  easytv-api  ── MySQL / Redis
easytv-partner  ──┘         │        ── object storage (local / OSS / Qiniu)
                            │        ── ffmpeg
                            ▼
                OpenAI-compatible gateway
                            ▼
              text / image / video / speech models
```

| Component | What it does | Default port |
| --- | --- | --- |
| easytv-api | Auth, canvas, agents, compositing, billing, storage | 8383 |
| easytv-web | Canvas, one-sentence-to-film, director stage, community | 3005 |
| easytv-manage | Users, review, pricing, gateway, growth | 3006 |
| easytv-partner | Commissions, withdrawals and promo material for partners | 3010 |

Final compositing and the canvas toolbar actions such as cropping and frame extraction run on the backend with ffmpeg, so the backend host must be able to run `ffmpeg` and `ffprobe`.

## How requests are authenticated

Signing in returns an access token. Every authenticated request then carries two headers:

```text
Authorization: Bearer <access_token>
EasyTV-User: <user_id>
```

Inside a team space, add an `EasyTV-Team` header. Leaving it out means the personal space. Admin console endpoints sit under `/admin/` and also require an administrator role.

Because nothing depends on cookies, the backend's cross-origin setup allows the three frontends to come from different domains, and the reverse proxy needs no extra layer against cross-site request forgery.

## Two layers of configuration

1. **Environment variables**: the database connection, the initial administrator password, the signing secret and the like. They are read once at startup, so changes need a restart.
2. **Settings table**: site name, gateway address and key, payment parameters, invite rules and the like. They are edited in the admin console and apply immediately.

The reason for this split is that operational actions should not need a redeploy. Changing the default model when a channel breaks, adjusting credit prices, or toggling a sign-in method are all just settings changes.

## How several nodes share work

Give each backend process a `WORKER_TAG` and it handles only jobs with the same tag. A process with no tag handles untagged jobs. Generation, compositing and media processing can all be split this way.

Three constraints apply with several nodes:

1. MySQL must be shared.
2. Redis is strongly recommended. Without it, rate limiting and verification codes live in process memory, and each node counts on its own.
3. Storage must be OSS or Qiniu. Per-node local disks do not work.

## Limits to be aware of

- **The backend does not parse canvas content.** Nodes and edges are stored as one JSON blob, capped at 2 MB per canvas. Node semantics belong entirely to the frontend, so you handle compatibility yourself when changing node structure.
- **No gateway, no generation.** EasyTV is not a model gateway. You must provide that layer.
- **API.md is the contract.** Change `API.md` in the easytv-api repository first, then the three frontends.

## FAQ

### Can I deploy only the studio and the backend?

Creators could use it, but model pricing, gateway settings and credit adjustments all live in the admin console, so initial setup is hard without it. The partner console can be skipped if you do not run a referral channel.

### Do the frontends have to run on Cloudflare Workers?

No. The repositories default to that preset, but you can build a Node server or run the Docker images.

### Why is canvas content not parsed on the backend?

So the frontend can add node types freely without changing the backend and database schema in step. The cost is that the backend cannot validate by node content.

### Does changing a value in the settings table need a restart?

No. Settings changed in the admin console apply immediately. Only environment variables need a restart.

## Summary

EasyTV comes down to three frontends, one backend and one gateway. Creative and operational logic sits in the backend, and model capability sits in the gateway. When you are ready to go live, see [production deployment](/docs/deploy) for domains, reverse proxy and the launch checklist, and [architecture](/docs/architecture) for more detail.
