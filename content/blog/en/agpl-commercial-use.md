---
title: Can you use EasyTV commercially under AGPL-3.0, and when do you need a commercial license?
description: How each EasyTV repository is licensed, what AGPL-3.0 asks of you when you self-host or run it as a paid service, and why closed-source or white-label hosting needs a separate commercial license.
category: license
tags: [AGPL-3.0, commercial license, self-hosting]
date: 2026-12-05
updated: 2026-12-05
---

Yes, commercial use is allowed. The EasyTV product repositories are dual-licensed under AGPL-3.0 and a commercial license. If you comply with AGPL-3.0 you can self-host, modify and charge for the service. You only need the commercial license when you do not want to publish your modified source code.

This post covers how EasyTV's own repositories are licensed. It is not legal advice. For contracts and compliance decisions, rely on the license text and your own counsel.

## Key points

- easytv-api, easytv-web, easytv-manage and easytv-partner are AGPL-3.0 and ship with a commercial license template.
- easytv-website (this site) is AGPL-3.0 only. No license is sold for it.
- AGPL-3.0 permits commercial use, including charging users.
- If you offer a modified version to others as a network service, you must make the corresponding source code available.
- Closed-source products, and SaaS or white-label hosting of a modified version without publishing the source, need a commercial license.

## License per repository

| Repository | What it does | License |
| --- | --- | --- |
| easytv-api | Go backend: auth, canvas, compositing, billing, storage | AGPL-3.0, plus commercial license template |
| easytv-web | Creator studio: canvas, one-sentence-to-film, director stage, community | AGPL-3.0, plus commercial license template |
| easytv-manage | Operations console: users, review, pricing, gateway | AGPL-3.0, plus commercial license template |
| easytv-partner | Self-service console for channel partners | AGPL-3.0, plus commercial license template |
| easytv-website | Project website and docs | AGPL-3.0 only |

See the [introduction](/docs/introduction) for how the repositories fit together, and the [license page](/docs/license) for the original wording.

## What AGPL-3.0 alone requires

The main difference between AGPL-3.0 and permissive licenses is that offering the software over a network counts as distribution. There are three common cases:

1. **You run it unmodified, for learning or internal use.** Deploy it and keep the existing copyright and license notices.
2. **You modify it and use it only inside your company.** With no outside users, there is no obligation to publish source to them.
3. **You modify it and offer it to others as a service.** Users of that service are entitled to the complete source of your modified version. Give them a way to get it, for example a repository link on the page.

Charging money does not change any of this. Selling memberships or credits is allowed under AGPL-3.0.

## When you need a commercial license

In these two cases the AGPL-3.0 disclosure duty usually conflicts with the business goal, so contact us for a commercial license:

- You ship EasyTV code as part of a closed-source product.
- You host a modified version as SaaS or white-label and do not want to publish the changes.

`COMMERCIAL-LICENSE.md` in each repository is a template. It takes effect only after both sides sign an order. Contact details are on the [license page](/docs/license).

## Limits to be aware of

- **Third-party parts are not covered by the commercial license.** The director stage is ported from open-director (MIT). The backend's user, payment and object-storage structure follows an upstream AGPL project, named in the NOTICE file of easytv-api. A commercial license cannot change the terms of those parts.
- **Dependencies keep their own licenses.** npm and Go dependencies stay under their original terms.
- **Models are outside the license.** EasyTV is not a model gateway. Text, image, video and audio requests are forwarded to the OpenAI-compatible gateway you configure, and model terms are set by that gateway and the model vendors.

## FAQ

### I built a paid site on EasyTV. Does that break the license?

No. AGPL-3.0 allows commercial use and charging. If you changed the code, the users of your service must be able to get your modified source.

### I only changed the name and colors in the UI. Do I still have to publish?

Yes. Once you offer a modified version to others, the duty is the same however small the change. If you would rather not publish, you need a commercial license.

### I deployed it without changing any code. What else is required?

Keep the existing copyright and license notices. If a user asks for the source, pointing to the official repositories is enough.

### With a commercial license, can I keep the whole codebase closed?

No. The commercial license covers only the parts EasyTV holds copyright in. Third-party code stays under its original license.

## Summary

Self-hosting, modifying and charging are all fine under AGPL-3.0, provided you publish the source of a modified version you offer to others. If you do not want to publish, take the commercial license. To start deploying, follow the [quickstart](/docs/quickstart).
