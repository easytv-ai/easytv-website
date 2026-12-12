协议正文（七个语种）。唯一来源是创作台仓库的 `easytv-web/app/content/legal`，这里是它的副本，所以单独检出官网也能构建。

不要直接改这里的 `.ts` 文件。创作台改了协议之后，在两个仓库并排的机器上运行：

```bash
pnpm sync:legal          # 把创作台那份拷过来，然后提交
pnpm sync:legal --check  # 只比对，不一致时退出码 1
```
