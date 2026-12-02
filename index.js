/**
 * 技能市场 —— Host 半边。
 *
 * 三条只读路由把 SkillHub 的公开接口转给本机界面（浏览器直连上游会被跨域挡住），
 * 一条写入路由负责把技能包落到本机技能目录。写入只发生在 <agentsHome>/skills/<slug>，
 * 以及 DSH home 下的一本已装台账；不改动任何已有技能目录，也不碰 profile 配置。
 */
import { inflateRawSync } from 'node:zlib'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'

/** Cordis 函数插件名。 */
export const name = 'skill-market'

/** 只用宿主的两项服务：路由注册与来源校验。 */
export const inject = ['webServer', 'connection']

const UPSTREAM = 'https://api.skillhub.cn'
const ROUTE_PREFIX = '/local-view-25e475c1/skillhub'
const SKILLS_ROUTE = `${ROUTE_PREFIX}/skills`
const CATEGORIES_ROUTE = `${ROUTE_PREFIX}/categories`
const INSTALLED_ROUTE = `${ROUTE_PREFIX}/installed`
const INSTALL_ROUTE = `${ROUTE_PREFIX}/install`
const UNINSTALL_ROUTE = `${ROUTE_PREFIX}/uninstall`
const CONTENT_ROUTE = `${ROUTE_PREFIX}/content`
const CONTENT_LIMIT = 200 * 1024
const BODY_LIMIT = 64 * 1024
const UPSTREAM_TIMEOUT_MS = 20000
const DOWNLOAD_TIMEOUT_MS = 60000

/** 共享 agent 配置根（与 DSH 的 dsh-home-paths 同一取值规则）。 */
function agentsHome() {
  const override = process.env.DSH_AGENTS_HOME
  if (typeof override === 'string' && override.trim() !== '') return override.trim()
  return join(homedir(), '.agents')
}

/** 用户级技能目录。 */
function skillsRoot() {
  return join(agentsHome(), 'skills')
}

/** 已装台账所在目录。 */
function ledgerDir() {
  const override = process.env.DSH_HOME
  const home = typeof override === 'string' && override.trim() !== '' ? override.trim() : join(homedir(), '.dsh')
  return join(home, 'skill-market')
}

function ledgerFile() {
  return join(ledgerDir(), 'installed.json')
}

function sendJson(res, status, payload) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(payload))
}

function methodNotAllowed(res, allow) {
  res.statusCode = 405
  res.setHeader('allow', allow)
  res.end()
}

/** 连接服务的同源/登录栅栏；没有该服务时按本机直连处理。 */
function rejected(ctx, req, res) {
  let connection
  try {
    connection = Reflect.get(ctx, 'connection')
  } catch {
    return false
  }
  if (connection === undefined || connection === null) return false
  if (typeof connection.requestRejection !== 'function') return false
  let rejection
  try {
    rejection = connection.requestRejection(req)
  } catch {
    return false
  }
  if (rejection === undefined || rejection === null || rejection === false || rejection === 0) return false
  res.statusCode = typeof rejection === 'number' ? rejection : 403
  res.end()
  return true
}

function readJsonBody(req) {
  return new Promise((resolve) => {
    const chunks = []
    let bytes = 0
    let settled = false
    const finish = (value) => {
      if (settled) return
      settled = true
      resolve(value)
    }
    req.on('data', (chunk) => {
      if (settled) return
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      bytes += buffer.length
      if (bytes > BODY_LIMIT) {
        finish(undefined)
        return
      }
      chunks.push(buffer)
    })
    req.on('end', () => {
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
        finish(parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : undefined)
      } catch {
        finish(undefined)
      }
    })
    req.on('error', () => finish(undefined))
  })
}

async function upstreamJson(path) {
  const response = await fetch(`${UPSTREAM}${path}`, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`上游返回 ${response.status}`)
  return response.json()
}

function clampInt(value, fallback, min, max) {
  const parsed = Number.parseInt(String(value ?? ''), 10)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(max, Math.max(min, parsed))
}

function textOf(value) {
  return typeof value === 'string' ? value : ''
}

/** 把上游技能条目压成本界面吃的形状。 */
function normalizeSkill(raw) {
  const namespace = raw?.namespace ?? {}
  const author =
    textOf(namespace.displayName) || textOf(raw?.ownerName) || textOf(namespace.handle) || '未知作者'
  return {
    slug: textOf(raw?.slug),
    name: textOf(raw?.name) || textOf(raw?.slug),
    description: textOf(raw?.description_zh) || textOf(raw?.description) || '',
    author,
    downloads: Number.isFinite(raw?.downloads) ? raw.downloads : 0,
    iconUrl: textOf(raw?.iconUrl),
    category: textOf(raw?.category),
    version: textOf(raw?.version),
    verified: raw?.verified === true,
  }
}

async function handleSkills(req, res) {
  const url = new URL(String(req.url ?? '/'), 'http://localhost')
  const page = clampInt(url.searchParams.get('page'), 1, 1, 5000)
  const pageSize = clampInt(url.searchParams.get('pageSize'), 24, 1, 60)
  const keyword = textOf(url.searchParams.get('keyword')).trim().slice(0, 80)
  const category = textOf(url.searchParams.get('category')).trim().slice(0, 80)
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
  if (keyword !== '') query.set('keyword', keyword)
  if (category !== '') query.set('category', category)
  try {
    const payload = await upstreamJson(`/api/skills?${query.toString()}`)
    const body = payload?.data ?? payload ?? {}
    const items = Array.isArray(body.skills) ? body.skills : Array.isArray(body.items) ? body.items : []
    sendJson(res, 200, {
      ok: true,
      page,
      pageSize,
      total: Number.isFinite(body.total) ? body.total : items.length,
      skills: items.map(normalizeSkill).filter((item) => item.slug !== ''),
    })
  } catch (error) {
    sendJson(res, 502, { ok: false, error: `取技能列表失败：${describe(error)}` })
  }
}

async function handleCategories(req, res) {
  try {
    const payload = await upstreamJson('/api/v1/categories')
    const items = Array.isArray(payload?.items) ? payload.items : []
    const categories = items
      .filter((item) => item?.active !== false && textOf(item?.key) !== '')
      .filter((item) => (Number.isFinite(item?.level) ? item.level : 1) === 1)
      .sort((left, right) => (left?.sortOrder ?? 0) - (right?.sortOrder ?? 0))
      .map((item) => ({ key: textOf(item.key), name: textOf(item.name) || textOf(item.nameEn) || textOf(item.key) }))
    sendJson(res, 200, { ok: true, categories })
  } catch (error) {
    sendJson(res, 502, { ok: false, error: `取分类失败：${describe(error)}` })
  }
}

async function readLedger() {
  try {
    const parsed = JSON.parse(await readFile(ledgerFile(), 'utf8'))
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

async function writeLedger(ledger) {
  await mkdir(ledgerDir(), { recursive: true })
  await writeFile(ledgerFile(), `${JSON.stringify(ledger, null, 2)}\n`, 'utf8')
}

/** 目录里真实存在 SKILL.md 才算已装；台账只补版本与时间。 */
async function listInstalled() {
  const root = skillsRoot()
  const ledger = await readLedger()
  let dirents = []
  try {
    dirents = await readdir(root, { withFileTypes: true })
  } catch {
    return { root, skills: [] }
  }
  const skills = []
  for (const dirent of dirents) {
    if (!dirent.isDirectory()) continue
    if (dirent.name.startsWith('.')) continue
    const skillFile = join(root, dirent.name, 'SKILL.md')
    try {
      const info = await stat(skillFile)
      if (!info.isFile()) continue
    } catch {
      continue
    }
    const record = ledger[dirent.name] ?? {}
    skills.push({
      slug: dirent.name,
      name: textOf(record.name) || dirent.name,
      version: textOf(record.version),
      installedAt: textOf(record.installedAt),
      iconUrl: textOf(record.iconUrl),
      description: textOf(record.description),
      author: textOf(record.author),
      downloads: Number.isFinite(record.downloads) ? record.downloads : null,
      category: textOf(record.category),
    })
  }
  skills.sort((left, right) => left.slug.localeCompare(right.slug))
  return { root, skills }
}

/** 上游批量取元数据：返回 slug → { iconUrl, name, description, author, category }。失败时安静返回空表。 */
async function fetchMeta(slugs) {
  const map = new Map()
  if (slugs.length === 0) return map
  try {
    const response = await fetch(`${UPSTREAM}/api/v1/skills/batch`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ slugs: slugs.slice(0, 40) }),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    })
    if (!response.ok) return map
    const payload = await response.json()
    const items = Array.isArray(payload?.items) ? payload.items : []
    for (const item of items) {
      const skill = item?.skill ?? item ?? {}
      const slug = textOf(skill.slug)
      if (slug === '') continue
      const stats = skill.stats ?? {}
      map.set(slug, {
        iconUrl: textOf(skill.iconUrl),
        name: textOf(skill.displayName) || textOf(skill.name),
        description: textOf(skill.summary_zh) || textOf(skill.summary),
        author: textOf(skill.githubAuthorLogin) || textOf(skill.upstream_owner_login),
        category: textOf(skill.category),
        downloads: Number.isFinite(stats.downloads) ? stats.downloads : null,
      })
    }
  } catch {
    // 上游取不到就退回台账与本地 SKILL.md。
  }
  return map
}

/** 读本地 SKILL.md 的 frontmatter，补 name 与 description。 */
async function readSkillFrontmatter(slug) {
  try {
    const raw = await readFile(join(skillsRoot(), slug, 'SKILL.md'), 'utf8')
    const text = raw.replace(/^\uFEFF/u, '')
    if (!text.startsWith('---')) return {}
    const end = text.indexOf('\n---', 3)
    if (end < 0) return {}
    const result = {}
    for (const line of text.slice(3, end).split(/\r?\n/u)) {
      const matched = /^(name|description|version)\s*:\s*(.+)$/iu.exec(line.trim())
      if (matched === null) continue
      let value = matched[2].trim()
      if (value.length > 1) {
        const first = value.slice(0, 1)
        if ((first === '"' || first === "'") && value.endsWith(first)) value = value.slice(1, -1)
      }
      result[matched[1].toLowerCase()] = value
    }
    return result
  } catch {
    return {}
  }
}

async function handleInstalled(req, res) {
  try {
    const { root, skills } = await listInstalled()
    const needsRemote = skills.filter((item) => item.iconUrl === '' || item.description === '').map((item) => item.slug)
    const remote = await fetchMeta(needsRemote)
    const ledger = await readLedger()
    let dirty = false
    for (const item of skills) {
      const record = ledger[item.slug] ?? {}
      const upstream = remote.get(item.slug)
      if (upstream !== undefined) {
        if (item.iconUrl === '' && upstream.iconUrl !== '') item.iconUrl = upstream.iconUrl
        if (item.description === '' && upstream.description !== '') item.description = upstream.description
        if (item.name === item.slug && upstream.name !== '') item.name = upstream.name
        if (upstream.author !== '') item.author = upstream.author
        if (item.category === '' && upstream.category !== '') item.category = upstream.category
        if (item.downloads === null && upstream.downloads !== null) item.downloads = upstream.downloads
      }
      if (item.description === '' || item.name === item.slug || item.version === '') {
        const local = await readSkillFrontmatter(item.slug)
        if (item.description === '' && textOf(local.description) !== '') item.description = local.description
        if (item.name === item.slug && textOf(local.name) !== '') item.name = local.name
        if (item.version === '' && textOf(local.version) !== '') item.version = local.version
      }
      if (item.description.length > 160) item.description = `${item.description.slice(0, 157)}…`
      const next = {
        ...record,
        name: item.name,
        version: item.version || textOf(record.version),
        installedAt: item.installedAt || new Date().toISOString(),
        iconUrl: item.iconUrl,
        description: item.description,
        author: item.author,
        category: item.category,
      }
      if (item.downloads !== null) next.downloads = item.downloads
      if (JSON.stringify(next) !== JSON.stringify(record)) {
        ledger[item.slug] = next
        dirty = true
      }
    }
    if (dirty) {
      try {
        await writeLedger(ledger)
      } catch {
        // 台账写不进去只影响下次是否重算。
      }
    }
    sendJson(res, 200, { ok: true, root, skills })
  } catch (error) {
    sendJson(res, 500, { ok: false, error: `读取已装技能失败：${describe(error)}` })
  }
}

/** 卸载：只删 skillsRoot/<slug> 这一层目录，并清掉台账里对应的一条。 */
async function handleContent(req, res) {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1')
  const slug = textOf(url.searchParams.get('slug'))
  if (!SLUG_PATTERN.test(slug)) {
    sendJson(res, 400, { ok: false, message: '技能名不合法' })
    return
  }
  const file = join(skillsRoot(), slug, 'SKILL.md')
  let content = ''
  try {
    const info = await stat(file)
    if (!info.isFile()) throw new Error('not-file')
    if (info.size > CONTENT_LIMIT) throw new Error('too-large')
    content = await readFile(file, 'utf8')
  } catch {
    sendJson(res, 404, { ok: false, message: '本机没有这个技能的说明文件' })
    return
  }
  sendJson(res, 200, { ok: true, slug, content })
}

async function handleUninstall(req, res) {
  const body = await readJsonBody(req)
  if (body === undefined) {
    sendJson(res, 400, { ok: false, error: '请求体不是合法 JSON' })
    return
  }
  const slug = textOf(body.slug).trim()
  if (!SLUG_PATTERN.test(slug)) {
    sendJson(res, 400, { ok: false, error: '技能标识不合法' })
    return
  }
  const root = skillsRoot()
  const target = join(root, slug)
  if (target !== join(root, slug) || !target.startsWith(root)) {
    sendJson(res, 400, { ok: false, error: '技能目录超出技能根目录' })
    return
  }
  try {
    const info = await stat(join(target, 'SKILL.md'))
    if (!info.isFile()) {
      sendJson(res, 404, { ok: false, error: '这个技能目录里没有 SKILL.md' })
      return
    }
  } catch {
    sendJson(res, 404, { ok: false, error: '这个技能没有装在本机' })
    return
  }
  try {
    await rm(target, { recursive: true, force: true })
  } catch (error) {
    sendJson(res, 500, { ok: false, error: `删除技能目录失败：${describe(error)}` })
    return
  }
  try {
    const ledger = await readLedger()
    if (Object.prototype.hasOwnProperty.call(ledger, slug)) {
      delete ledger[slug]
      await writeLedger(ledger)
    }
  } catch {
    // 目录已经删掉，台账残留只会让下次多查一次图标。
  }
  sendJson(res, 200, { ok: true, slug })
}

function describe(error) {
  if (error instanceof Error) return error.message
  return String(error)
}

const SLUG_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/

/** 只接受普通文件条目，拒绝绝对路径与 .. 跳出。 */
function safeEntryName(entryName) {
  const normalized = entryName.replace(/\\/gu, '/')
  if (normalized.startsWith('/')) return undefined
  if (/^[A-Za-z]:/u.test(normalized)) return undefined
  const parts = normalized.split('/').filter((part) => part !== '' && part !== '.')
  if (parts.length === 0) return undefined
  if (parts.some((part) => part === '..')) return undefined
  return parts.join('/')
}

/** 最小 zip 读取器：只认 stored 与 deflate，够技能包用。 */
function readZipEntries(buffer) {
  let eocd = -1
  const lowest = Math.max(0, buffer.length - 66000)
  for (let offset = buffer.length - 22; offset >= lowest; offset -= 1) {
    if (buffer.readUInt32LE(offset) === 0x06054b50) {
      eocd = offset
      break
    }
  }
  if (eocd < 0) throw new Error('技能包不是有效的 zip')
  const count = buffer.readUInt16LE(eocd + 10)
  let cursor = buffer.readUInt32LE(eocd + 16)
  const entries = []
  for (let index = 0; index < count; index += 1) {
    if (cursor + 46 > buffer.length) throw new Error('技能包目录损坏')
    if (buffer.readUInt32LE(cursor) !== 0x02014b50) throw new Error('技能包目录损坏')
    const method = buffer.readUInt16LE(cursor + 10)
    const compressedSize = buffer.readUInt32LE(cursor + 20)
    const nameLength = buffer.readUInt16LE(cursor + 28)
    const extraLength = buffer.readUInt16LE(cursor + 30)
    const commentLength = buffer.readUInt16LE(cursor + 32)
    const localOffset = buffer.readUInt32LE(cursor + 42)
    const rawName = buffer.toString('utf8', cursor + 46, cursor + 46 + nameLength)
    cursor += 46 + nameLength + extraLength + commentLength
    if (rawName.endsWith('/')) continue
    if (localOffset + 30 > buffer.length) continue
    const dataStart = localOffset + 30 + buffer.readUInt16LE(localOffset + 26) + buffer.readUInt16LE(localOffset + 28)
    const raw = buffer.subarray(dataStart, dataStart + compressedSize)
    const safeName = safeEntryName(rawName)
    if (safeName === undefined) continue
    if (method === 0) {
      entries.push({ name: safeName, data: Buffer.from(raw) })
    } else if (method === 8) {
      entries.push({ name: safeName, data: inflateRawSync(raw) })
    } else {
      throw new Error(`技能包用了不支持的压缩方式 ${method}`)
    }
  }
  return entries
}

async function handleInstall(ctx, req, res) {
  const body = await readJsonBody(req)
  if (body === undefined) {
    sendJson(res, 400, { ok: false, error: '请求体不是合法 JSON' })
    return
  }
  const slug = textOf(body.slug).trim()
  if (!SLUG_PATTERN.test(slug)) {
    sendJson(res, 400, { ok: false, error: '技能标识不合法' })
    return
  }
  const query = new URLSearchParams({ slug })
  const namespace = textOf(body.namespace).trim()
  if (namespace !== '') query.set('namespace', namespace)
  const version = textOf(body.version).trim()
  if (version !== '') query.set('version', version)

  let archive
  try {
    const response = await fetch(`${UPSTREAM}/api/v1/download?${query.toString()}`, {
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
    })
    if (!response.ok) {
      sendJson(res, 502, { ok: false, error: `下载技能包失败：上游返回 ${response.status}` })
      return
    }
    archive = Buffer.from(await response.arrayBuffer())
  } catch (error) {
    sendJson(res, 502, { ok: false, error: `下载技能包失败：${describe(error)}` })
    return
  }
  if (archive.length < 4 || archive.readUInt32LE(0) !== 0x04034b50) {
    sendJson(res, 502, { ok: false, error: '下载回来的不是 zip 技能包' })
    return
  }

  let entries
  try {
    entries = readZipEntries(archive)
  } catch (error) {
    sendJson(res, 502, { ok: false, error: `解包失败：${describe(error)}` })
    return
  }
  const skillEntry = entries.find((entry) => entry.name === 'SKILL.md' || entry.name.endsWith('/SKILL.md'))
  if (skillEntry === undefined) {
    sendJson(res, 502, { ok: false, error: '技能包里没有 SKILL.md' })
    return
  }
  const stripPrefix = skillEntry.name === 'SKILL.md' ? '' : skillEntry.name.slice(0, skillEntry.name.length - 'SKILL.md'.length)

  const target = join(skillsRoot(), slug)
  try {
    const existing = await stat(join(target, 'SKILL.md'))
    if (existing.isFile()) {
      sendJson(res, 409, { ok: false, error: '同名技能目录已存在，未覆盖' })
      return
    }
  } catch {
    // 目录还不存在，继续。
  }

  try {
    for (const entry of entries) {
      if (stripPrefix !== '' && !entry.name.startsWith(stripPrefix)) continue
      const relative = stripPrefix === '' ? entry.name : entry.name.slice(stripPrefix.length)
      const safeRelative = safeEntryName(relative)
      if (safeRelative === undefined) continue
      const destination = join(target, ...safeRelative.split('/'))
      await mkdir(join(destination, '..'), { recursive: true })
      await writeFile(destination, entry.data)
    }
  } catch (error) {
    sendJson(res, 500, { ok: false, error: `写入技能目录失败：${describe(error)}` })
    return
  }

  const ledger = await readLedger()
  ledger[slug] = {
    name: textOf(body.name) || slug,
    version,
    namespace,
    installedAt: new Date().toISOString(),
    iconUrl: textOf(body.iconUrl),
  }
  try {
    await writeLedger(ledger)
  } catch {
    // 台账写不进去不影响技能本体。
  }
  sendJson(res, 200, { ok: true, slug, path: target })
}

/**
 * 注册四条本机路由。
 * @param ctx - Cordis 上下文。
 */
export function apply(ctx) {
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: CONTENT_ROUTE,
        handler: async (req, res) => {
          if (rejected(ctx, req, res)) return
          if (req.method !== 'GET') {
            methodNotAllowed(res, 'GET')
            return
          }
          await handleContent(req, res)
        },
      }),
    `skill-market: GET ${CONTENT_ROUTE}`,
  )

  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: SKILLS_ROUTE,
        handler: async (req, res) => {
          if (rejected(ctx, req, res)) return
          if (req.method !== 'GET') {
            methodNotAllowed(res, 'GET')
            return
          }
          await handleSkills(req, res)
        },
      }),
    `skill-market: GET ${SKILLS_ROUTE}`,
  )
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: CATEGORIES_ROUTE,
        handler: async (req, res) => {
          if (rejected(ctx, req, res)) return
          if (req.method !== 'GET') {
            methodNotAllowed(res, 'GET')
            return
          }
          await handleCategories(req, res)
        },
      }),
    `skill-market: GET ${CATEGORIES_ROUTE}`,
  )
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: INSTALLED_ROUTE,
        handler: async (req, res) => {
          if (rejected(ctx, req, res)) return
          if (req.method !== 'GET') {
            methodNotAllowed(res, 'GET')
            return
          }
          await handleInstalled(req, res)
        },
      }),
    `skill-market: GET ${INSTALLED_ROUTE}`,
  )
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: INSTALL_ROUTE,
        handler: async (req, res) => {
          if (rejected(ctx, req, res)) return
          if (req.method !== 'POST') {
            methodNotAllowed(res, 'POST')
            return
          }
          await handleInstall(ctx, req, res)
        },
      }),
    `skill-market: POST ${INSTALL_ROUTE}`,
  )
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: UNINSTALL_ROUTE,
        handler: async (req, res) => {
          if (rejected(ctx, req, res)) return
          if (req.method !== 'POST') {
            methodNotAllowed(res, 'POST')
            return
          }
          await handleUninstall(req, res)
        },
      }),
    `skill-market: POST ${UNINSTALL_ROUTE}`,
  )
}
