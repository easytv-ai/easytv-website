---
title: How many steps does it take to self-host EasyTV with Docker?
description: The full sequence from an empty machine to a first finished clip. Start the backend and frontends with Docker Compose, sign in to the admin console, connect a model gateway and import pricing, add credits, then run one-sentence-to-film.
category: selfhost
tags: [Docker, self-hosting, quickstart]
date: 2026-12-05
updated: 2026-12-05
---

Four steps: start the stack with Docker Compose, sign in to the admin console and connect a model gateway, add credits to an account, then run one-sentence-to-film in the studio. With Docker installed and a working gateway token, the whole thing fits in a quarter of an hour.

One premise first. EasyTV does not ship models. Text, image, video and audio requests are forwarded to the OpenAI-compatible gateway you configure. Without a gateway the pages load, but nothing generates.

## Key points

- You need Docker 24 or later and Compose v2.
- Only two environment variables must be changed: `ROOT_PASSWORD` and `CRYPTO_SECRET`.
- `docker compose up -d` starts the API, MySQL and Redis only. Add `--profile full` to start the studio and the admin console as well.
- Default ports: API 8383, studio 3005, admin console 3006.
- A model without a price cannot be used in the studio, so importing pricing after connecting the gateway is required.

## Step 1: start the services

```bash
git clone https://github.com/easytv-ai/easytv-api.git
cd easytv-api
cp .env.example .env
```

Edit `.env` and change at least these two:

- `ROOT_PASSWORD`: password of the first administrator. The username defaults to `admin`. If the system has no administrator and this is unset, the API refuses to start.
- `CRYPTO_SECRET`: the signing secret. Generate it with `openssl rand -hex 32`.

Then start and check:

```bash
docker compose --profile full up -d
curl http://localhost:8383/healthz
```

Compose pulls prebuilt images and starts MySQL 8.4, Redis 7, the API, the studio and the admin console. On first start it creates the tables and the administrator. Images are published for amd64 and arm64.

## Step 2: connect the gateway and import pricing

Open `http://localhost:3006`, sign in as `admin` with the password you set, and configure these under System, in order:

1. **Site**: set the public studio address to `http://localhost:3005`. Invite links and payment callbacks use it.
2. **Gateway**: enter the gateway Base URL and key, fetch the model list, and import pricing for the models you want.
3. **Model pricing**: review the credit price of text, image and video models.

These settings take effect immediately, with no restart. Details are in [How to connect an OpenAI-compatible gateway to EasyTV](/blog/connect-openai-compatible-gateway).

## Step 3: add credits and make the first clip

Generation costs credits. In the admin console, find `admin` in the user list and use the credit adjustment to grant a test balance.

Then open `http://localhost:3005/create` and sign in with the same account. Enter one sentence, pick a duration, generate the plan, review it, build the canvas, generate layer by layer, and compose.

## Limits to be aware of

- **Change the addresses when accessing from another machine.** Set `PUBLIC_API_URL` and `PUBLIC_STUDIO_URL` in `.env` to addresses the browser can actually open. The API address is baked into the frontend bundle, so a container hostname will not work.
- **Image-to-video needs the gateway to download your assets.** Storage defaults to local disk. If the gateway cannot reach it, image-to-video fails while text-to-video usually still works. See [Image-to-video fails after self-hosting](/blog/image-to-video-needs-public-url).
- **This setup is for local trials.** Before serving others, change the default database passwords, move to object storage, and set up domains and a reverse proxy. The checklist is in [production deployment](/docs/deploy).
- **The partner console is not in Compose.** easytv-partner is deployed separately. See [partner console](/docs/partner).

## FAQ

### The studio opens, but generation does nothing or keeps failing. Why?

Usually the gateway is not configured, or the model has no imported price. Check that the gateway is saved in the admin console and that the model has a price under Model pricing.

### The API says there is no administrator at startup. What is wrong?

`ROOT_PASSWORD` is not set. When the system has no administrator, the API refuses to start.

### Can I deploy only the backend and run my own frontend?

Yes. Without `--profile full`, only the API, MySQL and Redis start. Run the frontends yourself as described in [running from source](/docs/install-source).

### I do not receive the verification code when signing in. What now?

In development you can turn off email delivery, and the code is printed in the API log. In production, configure SMTP or SMS.

## Summary

A local trial needs Docker, two environment variables and one gateway token. Once it runs, move storage, domains and passwords to real settings by following the [production deployment](/docs/deploy) checklist.
