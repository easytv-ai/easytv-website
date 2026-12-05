---
title: How do you connect an OpenAI-compatible gateway to EasyTV, and how is pricing calculated?
description: Which OpenAI-compatible routes EasyTV calls for text, image, speech and video models, how to connect a gateway in the admin console, the formula behind suggested credit prices at import, and the usual integration snags.
category: selfhost
tags: [OpenAI-compatible gateway, model pricing, self-hosting]
date: 2026-12-05
updated: 2026-12-05
---

In the admin console, open System → Gateway, enter the Base URL and key, fetch the model list, and import pricing for the models you want. That is the whole connection. EasyTV embeds no vendor SDK. Every model request goes to your gateway over OpenAI-style endpoints.

So switching models needs no change to EasyTV code, as long as the gateway can translate requests into the routes below. The reverse also holds: if the gateway does not expose a capability, the matching node in EasyTV cannot work.

## Key points

- The gateway address and key are stored in backend settings and take effect immediately, with no restart.
- EasyTV uses four kinds of routes: chat, image generation, speech synthesis and video generation.
- A model with no imported price cannot be used in the studio.
- The suggested price at import is USD cost × exchange rate × margin factor × credits per yuan, and every factor is adjustable.
- Asset URLs for image-to-video must be public addresses the gateway can reach.

## Routes the gateway must provide

| Type | Route | Notes |
| --- | --- | --- |
| Text | `POST /v1/chat/completions` | Up to 4 images can be attached for vision |
| Image | `POST /v1/images/generations` | Text-to-image and image-to-image |
| Speech | `POST /v1/audio/speech` | Voice-over |
| Video | `POST /v1/videos`, then `GET /v1/videos/{job_id}` | Asynchronous job, polled for the result |

Reference assets are passed as an `input_references` array. Each item carries a type, a URL and a role such as first frame, last frame or reference image.

## Connecting, step by step

1. Prepare a gateway token that can call the text, image and video models you plan to use.
2. Sign in to the admin console as `admin` and open System → Gateway.
3. Enter the Base URL and key, then save.
4. Fetch the model list and import pricing for the models you want.
5. Under Model pricing, review credit prices per second, per image and per call. The cost estimate shown in the studio reads from here.

If the gateway serves calls and pricing from different domains, you can set a separate Base URL for pricing. To see the gateway balance in the console, enter the system access token from the gateway's own console, because a calling key cannot read the real balance. Administrators get an in-app notice when the balance drops below a threshold, 20 USD by default.

## How the suggested price is calculated

```text
suggested credits = gateway USD cost × exchange rate × margin factor × credits per yuan
```

The defaults are an exchange rate of 7.3, a margin factor of 3 and 20 credits per yuan. Token-billed models are converted to a per-call, per-image or per-second price using assumed usage.

A worked example with an assumed number: if a video model costs an assumed 0.01 USD per second on the gateway, the suggestion is 0.01 × 7.3 × 3 × 20 = 4.38 credits per second. This is an illustration, not the real price of any model.

Imported prices are suggestions. Review them by hand. Video is billed per second, so one wrong factor skews the cost of every clip.

## Limits to be aware of

- **Do not add an extra `/v1` to the Base URL.** Follow the hint in the console field and do not stack it on top of a path from the gateway's docs.
- **A chat model alone is not enough.** Image and video nodes need the gateway to expose the matching routes, or they fail.
- **Talking-head mode needs a video model that speaks the script.** Tag such models with the native audio ability in pricing so the mode lists them.
- **Retries are bounded.** On 429 or 503 the backend retries at most twice. On 502 or 504 the upstream may already have created a job, so the request is not resent.

## FAQ

### The gateway returns success but the studio stays queued. How do I debug it?

Read the upstream error in the API log first, then confirm the model has an imported price.

### Do I need to change code to switch model vendors?

No. Switch the channel on the gateway side, then fetch models and import pricing again in the admin console.

### Can I ignore the suggested price?

Yes. It is only the initial value at import. Both the standard price and the member price of each model can be edited under Model pricing.

### Can one EasyTV instance use several gateways at once?

The current settings hold one gateway address and key. If you need several vendors, aggregate them behind one entry point on the gateway side.

## Summary

Two things matter when connecting a gateway. It must expose chat, image, speech and video routes, and each model must have a reviewed price. The full list of settings is in [gateway setup](/docs/gateway), and credit and member pricing rules are in [billing and payments](/docs/billing).
