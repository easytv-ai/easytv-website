# 博客选题库

定时任务从「待写」里自上而下取题，尽量和上一篇不同栏目；写完后移到「已发布」并补上 slug。新想到的问题随时追加到对应栏目末尾。

选题标准：是开发者或准备自部署的人会原样问出来的问题；能用文档和仓库代码核实；与已发布文章不重复。「待写」总数少于 5 条时，补 5 条新选题。

## 待写

### 版本说明（release）
- （某个产品仓库的 CHANGELOG.md 出现新的正式版本号时，为它写一篇；只有 Unreleased 时不写）

### 自部署实战（selfhost）
- 怎么给自部署的 EasyTV 接上微信支付和支付宝？
- 多台机器跑 EasyTV 后端，生成和合成任务怎么分流？
- 自部署 EasyTV 需要装 ffmpeg 吗？没装会影响哪些功能？
- 不想配邮件和短信，本地开发怎么登录 EasyTV？

### 技术分享（engineering）
- 一句话成片在后端分成哪几步？
- 画布为什么整张存成 JSON？版本和并发修改怎么处理？
- 3D 导演台是怎么接进画布的？
- EasyTV 怎么把不同厂商的视频模型统一成一套调用？

### 开源与许可（license）
- EasyTV 里哪些部分来自第三方？它们各是什么协议？
- 给 EasyTV 提交代码需要注意什么？

### 选型对比（compare）
- 挑开源 AI 短剧工具时，应该看哪些能力？
- 自己搭 AI 短剧平台，模型网关该怎么选？只讲判断维度

## 已发布

### 自部署实战（selfhost）
- 用 Docker 自部署 EasyTV 需要几步？ → self-host-docker-quickstart
- 怎么把 OpenAI 兼容网关接到 EasyTV？定价是怎么算出来的？ → connect-openai-compatible-gateway
- 自部署 EasyTV 后文生视频正常、图生视频失败，怎么办？ → image-to-video-needs-public-url
- EasyTV 上线前要检查哪些配置？一份生产部署清单 → production-deployment-checklist
- EasyTV 的前端怎么部署到 Cloudflare Workers、Node 主机或 Docker？ → deploy-frontends-workers-node-docker

### 技术分享（engineering）
- EasyTV 的架构是怎样的？三个前端、一个后端和模型网关怎么配合？ → how-easytv-is-put-together
- EasyTV 的积分是怎么实现预扣、结算和退回的？ → how-credits-freeze-settle-refund

### 开源与许可（license）
- EasyTV 用的 AGPL-3.0 能商用吗？什么时候要买商业许可？ → agpl-commercial-use

### 选型对比（compare）
- AI 短剧创作平台选自托管开源还是商业 SaaS？按哪些维度判断？ → self-hosted-vs-saas-ai-short-drama
