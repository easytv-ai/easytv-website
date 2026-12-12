// 协议正文的唯一来源是创作台仓库 easytv-web/app/content/legal，官网仓库里放一份副本，
// 这样单独检出官网也能构建。两个仓库并排时：
//   pnpm sync:legal          把创作台那份拷过来
//   pnpm sync:legal --check  只比对，有差异时退出码 1（创作台改了协议后提醒同步）
// 旁边没有 easytv-web 时两种模式都直接跳过。
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const source = fileURLToPath(new URL('../../easytv-web/app/content/legal', import.meta.url))
const target = fileURLToPath(new URL('../app/content/legal', import.meta.url))
const check = process.argv.includes('--check')
const wanted = name => name.endsWith('.ts') && !name.endsWith('.test.ts')

if (!existsSync(source)) {
  console.log('旁边没有 easytv-web，跳过协议正文同步。')
  process.exit(0)
}

const files = readdirSync(source).filter(wanted).sort()
const stale = readdirSync(target).filter(name => wanted(name) && !files.includes(name))
const changed = files.filter((name) => {
  const next = readFileSync(join(source, name))
  const path = join(target, name)
  return !existsSync(path) || !readFileSync(path).equals(next)
})

if (check) {
  if (changed.length || stale.length) {
    console.error(`协议正文与创作台不一致：${[...changed, ...stale].join('、')}。运行 pnpm sync:legal 同步。`)
    process.exit(1)
  }
  console.log('协议正文与创作台一致。')
  process.exit(0)
}

for (const name of changed)
  writeFileSync(join(target, name), readFileSync(join(source, name)))
for (const name of stale)
  rmSync(join(target, name))
console.log(changed.length || stale.length ? `已同步 ${changed.length} 个文件，移除 ${stale.length} 个。` : '协议正文已是最新。')
