---
title: Text-to-video works but image-to-video fails after self-hosting EasyTV. How do you fix it?
description: Image-to-video usually fails because the model gateway cannot download assets from local storage. This post explains the cause, how to configure each of the three storage backends, and which to pick for local development, single-host and production setups.
category: selfhost
tags: [object storage, image-to-video, self-hosting]
date: 2026-12-05
updated: 2026-12-05
---

In most cases the gateway cannot download your asset. For image-to-video, EasyTV sends the URL of the first frame or reference image to the gateway, and the gateway fetches it with an HTTP GET. The default local storage is reachable only from your machine, so a gateway on the internet cannot fetch it and the job fails. Text-to-video carries no asset, so it is unaffected.

The fix is to give assets an address the gateway can reach. Either set a public address for local storage, or switch to object storage.

## Key points

- EasyTV supports three storage backends: local disk, Alibaba Cloud OSS and Qiniu. You can switch at runtime without changing code.
- Local disk is the default. The directory comes from `UPLOAD_DIR` and is served under the `/upload/` path.
- For image-to-video on local storage, set the `UploadBaseUrl` setting to an address the gateway can reach.
- Setting `OSS_BUCKET` enables OSS, and the local directory is no longer written.
- Qiniu is configured in console settings and takes effect immediately.

## Confirm this is the problem

1. Run text-to-video with the same video model and no image. If it succeeds, the gateway and pricing are fine.
2. Run image-to-video with a first frame. If it fails, read the upstream error in the API log.
3. Copy the asset URL and open it with a browser or `curl` from a machine outside your network. If it does not open, this post describes your problem.

If text-to-video fails too, the issue is the gateway or model pricing. See [How to connect an OpenAI-compatible gateway to EasyTV](/blog/connect-openai-compatible-gateway).

## Configuring the three backends

| Storage | How to enable | Asset address |
| --- | --- | --- |
| Local disk | Default | Needs `UploadBaseUrl` to get a public address |
| Alibaba Cloud OSS | Set `OSS_BUCKET` and related variables, then restart | Bucket public domain or CDN domain |
| Qiniu | Fill in System → Gateway and storage in the admin console | Qiniu CDN domain |

**Local disk.** Set `UploadBaseUrl` to an address the gateway can reach, for example:

```text
http://your-public-ip:8383/upload
```

A tunnel also works. When the gateway runs on the same machine as EasyTV, the host address is sometimes enough.

**Alibaba Cloud OSS.** Environment variables are read once at startup: `OSS_BUCKET`, `OSS_ENDPOINT`, `OSS_ACCESS_KEY_ID`, `OSS_ACCESS_KEY_SECRET`, `OSS_BASE_URL`, plus `OSS_PREFIX` and `OSS_PUBLIC_READ`. In production, use a sub-account limited to upload and read.

**Qiniu.** Enter the access key, secret key, bucket name and domain. Once enabled, uploads and generated files use Qiniu's public addresses, and `UploadBaseUrl` is usually not needed.

## Which to pick

| Scenario | Recommendation |
| --- | --- |
| Local development | Local disk. Add `UploadBaseUrl` when you need image-to-video |
| Single self-hosted machine | Local disk, with Nginx serving `/upload/` directly |
| Production with a CDN | OSS or Qiniu |
| Several API nodes | OSS or Qiniu is required. Per-node local disks do not work |

## Limits to be aware of

- **Without CORS on the bucket, cropping and frame extraction in the studio cannot read pixels.** Add the storage domain to the studio's `NUXT_PUBLIC_MEDIA_HOSTS` so requests go through the server-side proxy.
- **Public read means anyone with the URL can fetch the file.** If assets must stay private, evaluate signed URLs or access control instead of turning on public read.
- **The address behind `UploadBaseUrl` must be stable.** If a tunnel address changes, asset URLs referenced by earlier jobs stop working.

## FAQ

### Why is text-to-video unaffected?

Text-to-video sends only a prompt, with no asset URL, so the gateway never has to download a file from you.

### After switching storage, do old assets still work?

Old files stay where they were. The switch affects only files uploaded or generated afterwards. Whether old assets remain reachable depends on whether the old storage is still serving them.

### Do I still need `UploadBaseUrl` with OSS?

No. With OSS enabled, asset addresses come from `OSS_BASE_URL`, and `/upload/` is no longer the main path.

### Do failing reference images have the same cause?

Yes. First frames, last frames and reference images are all downloaded by the gateway, and all fail when unreachable.

## Summary

When image-to-video fails, first check whether the asset URL opens from outside your network. For a local trial, give local storage a public address. For production, move to OSS or Qiniu. All variables are documented in [object storage](/docs/storage).
