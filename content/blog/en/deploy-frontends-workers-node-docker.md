---
title: How do you deploy the EasyTV frontends to Cloudflare Workers, a Node host or Docker?
description: The three EasyTV frontends are Nuxt apps, and the same code deploys three ways. Cloudflare Workers is the repository default, a different Nitro preset runs it on any Node host, and GHCR images need no build. Here are the commands, variables and limits of each.
category: selfhost
tags: [self-hosting, frontend deployment, Cloudflare Workers, Docker]
date: 2026-12-21
updated: 2026-12-21
---

The three EasyTV frontends (the studio easytv-web, the admin console easytv-manage and the partner console easytv-partner) are Nuxt apps, and there are three ways to deploy them: Cloudflare Workers, which is the repository default, a Node host with a different Nitro preset, or the prebuilt images on GHCR. All three run the same code. What differs is who builds it and when the address variables take effect.

This article assumes the easytv-api backend is already running at an address a browser can reach. If it is not, start with the [Docker quickstart](/blog/self-host-docker-quickstart).

## Key points

- All three frontends default to the `cloudflare_module` Nitro preset, and `pnpm deploy` is a build followed by `wrangler deploy`.
- After `NITRO_PRESET=node-server pnpm build`, `node .output/server/index.mjs` starts the app on any Node host.
- Every push to `master` and every version tag publishes `linux/amd64` and `linux/arm64` images to GHCR, and the `NUXT_PUBLIC_*` variables are read when the container starts.
- Every `NUXT_PUBLIC_*` address is used by the browser, so it must be reachable from the browser. A Docker-internal service name will not work.
- `NUXT_PUBLIC_*` values end up in the pages sent to visitors. Never put a secret in them.

## Pick a method first

| Method | Who builds | Where the addresses go | Good fit |
| --- | --- | --- | --- |
| Cloudflare Workers | You, with `pnpm deploy` | `.env.production`, before the build | You already use Cloudflare and do not want to run servers |
| Node host | You, with `pnpm build` | `.env.production` before the build, or environment variables at start | You have your own machines, or you changed the code and need your own build |
| Docker image | Nobody, you pull the image | Container environment variables | You have not changed the frontend code and want it running quickly. The official images do not contain your changes |

Ports and variables for each app:

| App | Default port | Main address variables |
| --- | --- | --- |
| easytv-web | 3005 | `NUXT_PUBLIC_API_BASE_URL`, `NUXT_PUBLIC_SITE_URL`, `NUXT_PUBLIC_MANAGE_URL`, `NUXT_PUBLIC_MEDIA_HOSTS` |
| easytv-manage | 3006 | `NUXT_PUBLIC_API_BASE_URL`, `NUXT_PUBLIC_STUDIO_URL`, `NUXT_PUBLIC_PARTNER_URL` |
| easytv-partner | 3010 | `NUXT_PUBLIC_API_BASE_URL`, `NUXT_PUBLIC_STUDIO_URL` |

Each repository's `.env.example` has the full list and explains what each variable means. Every default points at `localhost`, so a public deployment has to change them.

## Method 1: Cloudflare Workers

This is the repository default, and the steps are the same in all three repositories:

```bash
pnpm install
cp .env.example .env.production   # fill in production values
pnpm deploy
```

`pnpm deploy` does two things. It builds with `.env.production`, then runs `wrangler deploy`. The Worker name, the static assets directory and the `nodejs_compat` compatibility flag live in each repository's `wrangler.jsonc`.

Things to know:

- You need your own Cloudflare account, and wrangler on your machine must be logged in.
- `wrangler.jsonc` defines no domain routes. Attaching a custom domain is something you do on the Cloudflare side.
- The build needs Node.js 22.5 or later and pnpm 10 or later.

## Method 2: a Node host

Build with a different Nitro preset and the output is an ordinary Node server:

```bash
cp .env.example .env.production   # fill in production values
NITRO_PRESET=node-server pnpm build
node .output/server/index.mjs
```

Only the `.output` directory is needed at run time. Set the listen address and port with the `HOST` and `PORT` environment variables. The images use `0.0.0.0` and the ports in the table above.

Process supervision, HTTPS and the reverse proxy are yours to set up. The [production deployment](/docs/deploy) page has a proxy example.

## Method 3: Docker images

All three images are on GHCR. For the studio:

```bash
docker run -d -p 3005:3005 \
  -e NUXT_PUBLIC_API_BASE_URL=https://api.example.com \
  -e NUXT_PUBLIC_SITE_URL=https://studio.example.com \
  ghcr.io/easytv-ai/easytv-web:latest
```

For the admin and partner consoles, change the image name to `easytv-manage` or `easytv-partner`, the port to 3006 or 3010, and set the variables from the table.

To bring up the whole stack at once, use the `docker-compose.yml` in the easytv-api repository:

```bash
docker compose --profile full up -d
```

The `full` profile starts the three frontends alongside the API, MySQL and Redis. In that setup the frontend addresses come from `PUBLIC_API_URL`, `PUBLIC_STUDIO_URL` and `PUBLIC_PARTNER_URL` in `.env`, and the defaults assume everything runs on `localhost`. On a server, set them to addresses a browser can open, not a Compose service name such as `http://api:8383`.

## Why the two consoles have an extra /config.js

Pages in the admin console and the partner console are prerendered, so the HTML carries the addresses from build time. To let one image point at anyone's backend, these two apps add a step:

1. The Node server answers `/config.js` from the container's own `NUXT_PUBLIC_*` environment.
2. Every page loads that script before the app starts.
3. A plugin that runs before all others writes the values into the client runtime config.

Two limits follow from this:

- An address must start with `http://` or `https://`. Anything else is ignored and the build-time default stays in place.
- A purely static deployment made with `pnpm generate` has no `/config.js`, so it uses the build-time values. Put the addresses in `.env.production` before building.

## Where to take extra care

- **Do not expose the admin console to the whole internet.** It can adjust credits, change prices and process refunds. Put it behind an IP allowlist or a VPN at minimum.
- **When your storage bucket has no CORS headers**, cropping and frame extraction in the studio cannot read pixels. Add the bucket host to `NUXT_PUBLIC_MEDIA_HOSTS` so those requests go through the studio's server-side media proxy. This is also why the studio is a poor fit for purely static hosting.
- **If you deploy a modified build**, point `NUXT_PUBLIC_REPO_URL` at your own repository. It is the target of the "Open source" link in the studio sidebar, and leaving it empty hides the link. For what AGPL-3.0 requires, see [Can you use AGPL-3.0 commercially?](/blog/agpl-commercial-use)

## FAQ

### Do all three frontends have to be deployed the same way?

No. The apps are independent and only point at the same API and at each other through their address variables. You can mix methods, for example the studio on Cloudflare Workers and both consoles in Docker on a private network.

### Can the frontends and the API live on different domains?

Yes. Authentication uses a request header, not a cookie, and the API's CORS settings accept other origins. One subdomain per app plus one for the API is the layout the documentation recommends.

### Do I have to rebuild after changing the API address?

It depends on the method. With a Docker image, change the container's environment variables and restart it. With the repository's Cloudflare Workers flow, the address is written to `.env.production` before the build, so run `pnpm deploy` again.

## Summary

If you have not touched the frontend code, use the GHCR images or the Compose `full` profile. If you have, deploy to Cloudflare Workers with `pnpm deploy`, or switch to the `node-server` preset and run it on your own machines. Either way, set `NUXT_PUBLIC_*` to addresses a browser can reach first. The remaining pre-launch checks are in the [production deployment checklist](/blog/production-deployment-checklist).
