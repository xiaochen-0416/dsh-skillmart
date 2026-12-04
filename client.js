/**
 * 技能市场 —— Client 半边。
 *
 * 左侧栏放一个入口，打开了就在主区域显示技能列表：按分类和关键词浏览 SkillHub，
 * 卡片展示图标、名称、简介、作者与下载量，点一下装进本机技能目录。
 * 所有取数与写盘都走本包 Host 半边注册的 /local-view-25e475c1/skillhub 路由。
 */
window.__ModuleLoader__.load({
  id: '@dsh-local/view-25e475c1-3ab1-47c1-bb94-8947498c3bed',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const NS = 'skillMarketPanel'
    const PANEL_ID = 'skill-market'
    const PANEL_ORDER = 5
    const API = '/local-view-25e475c1/skillhub'
    const PAGE_SIZE = 24

    const ZH = {
      'panel.title': '技能市场',
      'panel.subtitle': '浏览 SkillHub 上的技能，点一下就装进本机技能目录',
      'search.placeholder': '搜技能名称或用途，回车搜索',
      'search.action': '搜索',
      'category.all': '全部',
      'metric.installed': '已装 {count}',
      'action.refresh': '刷新',
      'action.install': '安装',
      'action.installing': '安装中…',
      'action.installed': '已安装',
      'action.uninstall': '卸载',
      'action.uninstalling': '卸载中…',
      'action.confirmUninstall': '再点一下确认卸载',
      'action.uninstallHint': '把这个技能从本机技能目录删掉',
      'action.tryIt': '去试试',
      'action.close': '关闭',
      'detail.overview': '概述',
      'detail.version': '版本 {version}',
      'detail.downloadsUnknown': '下载量未知',
      'detail.categoryUnknown': '未分类',
      'detail.noContent': '本机没有这个技能的说明文件（SKILL.md）。',
      'notice.copied': '已复制「使用 {name} 技能：」，去对话里粘贴，再补上你要做的事',
      'notice.copyFailed': '复制没成功，请在新对话里直接说「用 {name} 技能帮我…」',
      'meta.downloads': '{count} 次下载',
      'meta.author': '作者 {name}',
      'meta.localAuthor': '本机',
      'state.loading': '正在读取技能列表…',
      'state.empty': '没有找到匹配的技能，换个关键词或分类试试',
      'state.total': '共 {count} 个技能',
      'state.installedTotal': '共 {count} 个已装技能',
      'state.installedAt': '已装于 {time}',
      'state.noInstalled': '还没有装过技能，点回全部挑一个试试',
      'action.toggleInstalled': '点一下只看已装，再点回全部',
      'notice.installed': '已装好「{name}」',
      'notice.uninstalled': '已卸载「{name}」',
      'notice.uninstallFailed': '卸载没成功：{message}',
      'notice.installFailed': '安装没成功：{message}',
      'notice.dismiss': '知道了',
      'pager.prev': '上一页',
      'pager.next': '下一页',
      'pager.info': '第 {page} / {pages} 页',
      'error.list': '技能列表没取回来：{message}',
      'error.categories': '分类没取回来：{message}',
      'error.installed': '本机已装清单没读出来：{message}',
    }

    const EN = {
      'panel.title': 'Skill Market',
      'panel.subtitle': 'Browse skills on SkillHub and install one into the local skills folder',
      'search.placeholder': 'Search skills, press Enter',
      'search.action': 'Search',
      'category.all': 'All',
      'metric.installed': '{count} installed',
      'action.refresh': 'Refresh',
      'action.install': 'Install',
      'action.installing': 'Installing…',
      'action.installed': 'Installed',
      'action.uninstall': 'Remove',
      'action.uninstalling': 'Removing…',
      'action.confirmUninstall': 'Click again to remove',
      'action.uninstallHint': 'Delete this skill from the local skills folder',
      'action.tryIt': 'Try it',
      'action.close': 'Close',
      'detail.overview': 'Overview',
      'detail.version': 'Version {version}',
      'detail.downloadsUnknown': 'Downloads unknown',
      'detail.categoryUnknown': 'Uncategorized',
      'detail.noContent': 'No SKILL.md for this skill on this machine.',
      'notice.copied': 'Copied the skill call phrase — paste it in a chat and add what you need',
      'notice.copyFailed': 'Copy failed — just say the skill name in a new chat',
      'meta.downloads': '{count} downloads',
      'meta.author': 'by {name}',
      'meta.localAuthor': 'local',
      'state.loading': 'Loading skills…',
      'state.empty': 'No matching skill; try another keyword or category',
      'state.total': '{count} skills',
      'state.installedTotal': '{count} installed skills',
      'state.installedAt': 'Installed {time}',
      'state.noInstalled': 'Nothing installed yet; switch back to all skills',
      'action.toggleInstalled': 'Click to show only installed, click again for all',
      'notice.installed': 'Installed “{name}”',
      'notice.uninstalled': 'Removed “{name}”',
      'notice.uninstallFailed': 'Remove failed: {message}',
      'notice.installFailed': 'Install failed: {message}',
      'notice.dismiss': 'Dismiss',
      'pager.prev': 'Previous',
      'pager.next': 'Next',
      'pager.info': 'Page {page} / {pages}',
      'error.list': 'Could not load skills: {message}',
      'error.categories': 'Could not load categories: {message}',
      'error.installed': 'Could not read installed skills: {message}',
    }

    function interpolate(text, vars) {
      if (vars === undefined || vars === null) return text
      return text.replace(/\{(\w+)\}/gu, (match, key) => {
        const value = vars[key]
        return value === undefined || value === null ? match : String(value)
      })
    }

    function fallbackTranslate(key, vars) {
      return interpolate(ZH[key] ?? key, vars)
    }

    /** 优先用宿主给的 t；拿不到真字典时退回内置中文。 */
    function translate(props) {
      const provided = props !== null && typeof props === 'object' ? props.t : undefined
      return (key, vars) => {
        if (typeof provided === 'function') {
          try {
            const value = provided(key, vars)
            if (typeof value === 'string' && value !== '' && value !== key && value.indexOf(NS) < 0) return interpolate(value, vars)
          } catch {
            // 忽略，用内置字典。
          }
        }
        return fallbackTranslate(key, vars)
      }
    }

    function messageOf(error) {
      if (error instanceof Error && error.message !== '') return error.message
      return String(error)
    }

    function formatCount(value) {
      const number = Number.isFinite(value) ? value : 0
      if (number >= 100000000) return `${(number / 100000000).toFixed(1).replace(/\.0$/u, '')}亿`
      if (number >= 10000) return `${(number / 10000).toFixed(1).replace(/\.0$/u, '')}万`
      return String(number)
    }

    async function getJson(path, signal) {
      const response = await fetch(path, { signal, headers: { accept: 'application/json' } })
      const payload = await response.json().catch(() => null)
      if (!response.ok) {
        const reason = payload !== null && typeof payload === 'object' && typeof payload.error === 'string' ? payload.error : `HTTP ${response.status}`
        throw new Error(reason)
      }
      if (payload === null || typeof payload !== 'object') throw new Error('返回内容不是 JSON')
      if (payload.ok === false) throw new Error(typeof payload.error === 'string' ? payload.error : '返回失败')
      return payload
    }

    const ICON_SIZE = 36

    /** 没有图标时按名字取一个稳定的色相，字母底就不会一片灰。 */
    function avatarHue(seed) {
      const text = String(seed || '?')
      let hash = 0
      for (let index = 0; index < text.length; index += 1) {
        hash = (hash * 31 + text.charCodeAt(index)) % 360
      }
      return hash
    }

    function Avatar(props) {
      const { skill } = props
      const initial = (skill.name || skill.slug || '?').slice(0, 1).toUpperCase()
      const hue = avatarHue(skill.name || skill.slug)
      return h(
        'span',
        {
          className: 'sm-avatar',
          'aria-hidden': 'true',
          style: { '--sm-hue': String(hue) },
        },
        h('span', { className: 'sm-avatar-letter' }, initial),
        skill.iconUrl === ''
          ? null
          : h('img', {
              className: 'sm-avatar-img',
              src: skill.iconUrl,
              alt: '',
              loading: 'lazy',
              referrerPolicy: 'no-referrer',
              onError: (event) => {
                event.currentTarget.style.visibility = 'hidden'
              },
            }),
      )
    }

    function DownloadGlyph() {
      return h(
        'svg',
        { width: 12, height: 12, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
        h('path', { d: 'M12 4v11' }),
        h('path', { d: 'm7 11 5 5 5-5' }),
        h('path', { d: 'M5 20h14' }),
      )
    }

    function SkillCard(props) {
      const { skill, installed, busy, onInstall, onUninstall, uninstalling, pendingSlug, t } = props
      const isBusy = busy === skill.slug
      const isInstalled = installed[skill.slug] === true
      const isUninstalling = uninstalling === skill.slug
      const isPending = pendingSlug === skill.slug
      const rawAuthor = typeof skill.author === 'string' ? skill.author : ''
      const localAuthor = t('meta.localAuthor')
      const sourceTag =
        rawAuthor === '' || rawAuthor === localAuthor
          ? ''
          : rawAuthor.replace(/^user_/, '').replace(/^org-/, '').slice(0, 8)
      const action = isInstalled
        ? h(
            'button',
            {
              type: 'button',
              className: isPending ? 'sm-uninstall sm-uninstall-armed' : 'sm-uninstall',
              disabled: isUninstalling,
              title: t('action.uninstallHint'),
              onClick: (event) => {
                if (event && typeof event.stopPropagation === 'function') event.stopPropagation()
                onUninstall(skill)
              },
            },
            isUninstalling
              ? t('action.uninstalling')
              : isPending
                ? t('action.confirmUninstall')
                : t('action.uninstall'),
          )
        : h(
            'button',
            {
              type: 'button',
              className: 'sm-install',
              disabled: isBusy,
              onClick: (event) => {
                if (event && typeof event.stopPropagation === 'function') event.stopPropagation()
                onInstall(skill)
              },
            },
            isBusy ? t('action.installing') : t('action.install'),
          )
      return h(
        'article',
        {
          className: 'sm-card sm-card-clickable',
          role: 'button',
          tabIndex: 0,
          onClick: () => {
            if (typeof props.onOpen === 'function') props.onOpen(skill)
          },
          onKeyDown: (event) => {
            if (event && event.key === 'Enter' && typeof props.onOpen === 'function') props.onOpen(skill)
          },
        },
        h(
          'div',
          { className: 'sm-card-head' },
          h(Avatar, { skill }),
          h(
            'div',
            { className: 'sm-card-titles' },
            h(
              'div',
              { className: 'sm-card-name', title: skill.name },
              skill.name,
              sourceTag === '' ? null : h('span', { className: 'sm-card-source' }, ' · ' + sourceTag),
            ),
            h('div', { className: 'sm-card-author' }, t('meta.author', { name: skill.author })),
          ),
        ),
        h('p', { className: 'sm-card-desc' }, skill.description === '' ? '—' : skill.description),
        h(
          'div',
          { className: 'sm-card-foot' },
          h('span', { className: 'sm-metric' }, skill.downloads === null ? skill.version : h(DownloadGlyph, {}), skill.downloads === null ? '' : t('meta.downloads', { count: formatCount(skill.downloads) })),
          action,
        ),
      )
    }

    function DetailPanel(props) {
      const { skill, content, loading, t, installed, onClose, onTry, onInstall, onUninstall } = props
      const isInstalled = installed[skill.slug] === true
      return h(
        'div',
        {
          className: 'sm-mask',
          onClick: () => {
            onClose()
          },
        },
        h(
          'div',
          {
            className: 'sm-modal',
            onClick: (event) => {
              if (event && typeof event.stopPropagation === 'function') event.stopPropagation()
            },
          },
          h(
            'div',
            { className: 'sm-modal-head' },
            h(Avatar, { skill }),
            h(
              'div',
              { className: 'sm-modal-titles' },
              h('h2', { className: 'sm-modal-name' }, skill.name),
              h('div', { className: 'sm-modal-author' }, t('meta.author', { name: skill.author })),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'sm-modal-close',
                'aria-label': t('action.close'),
                onClick: () => {
                  onClose()
                },
              },
              '\u00d7',
            ),
          ),
          h(
            'div',
            { className: 'sm-modal-actions' },
            h(
              'button',
              {
                type: 'button',
                className: 'sm-try',
                onClick: () => {
                  onTry(skill)
                },
              },
              t('action.tryIt'),
            ),
            isInstalled
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'sm-ghost',
                    onClick: () => {
                      onUninstall(skill)
                    },
                  },
                  t('action.uninstall'),
                )
              : h(
                  'button',
                  {
                    type: 'button',
                    className: 'sm-ghost',
                    onClick: () => {
                      onInstall(skill)
                    },
                  },
                  t('action.install'),
                ),
          ),
          h(
            'div',
            { className: 'sm-modal-meta' },
            h('span', null, t('detail.version', { version: skill.version === '' ? '—' : skill.version })),
            h(
              'span',
              null,
              skill.downloads === null ? t('detail.downloadsUnknown') : t('meta.downloads', { count: formatCount(skill.downloads) }),
            ),
            h('span', null, skill.category === '' ? t('detail.categoryUnknown') : skill.category),
          ),
          h('p', { className: 'sm-modal-desc' }, skill.description === '' ? '—' : skill.description),
          h(
            'div',
            { className: 'sm-modal-section' },
            h('h3', { className: 'sm-modal-h3' }, t('detail.overview')),
            loading
              ? h('p', { className: 'sm-modal-hint' }, t('state.loading'))
              : h('pre', { className: 'sm-modal-pre' }, content === '' ? t('detail.noContent') : content),
          ),
          h('div', { className: 'sm-modal-id' }, 'ID: ' + skill.slug),
        ),
      )
    }

    function MarketPage(props) {
      const t = translate(props)
      const [input, setInput] = React.useState('')
      const [keyword, setKeyword] = React.useState('')
      const [category, setCategory] = React.useState('')
      const [page, setPage] = React.useState(1)
      const [skills, setSkills] = React.useState([])
      const [total, setTotal] = React.useState(0)
      const [loading, setLoading] = React.useState(true)
      const [listError, setListError] = React.useState('')
      const [categories, setCategories] = React.useState([])
      const [categoryError, setCategoryError] = React.useState('')
      const [installed, setInstalled] = React.useState({})
      const [installedError, setInstalledError] = React.useState('')
      const [busy, setBusy] = React.useState('')
      const [notice, setNotice] = React.useState(null)
      const [revision, setRevision] = React.useState(0)
      const [showInstalled, setShowInstalled] = React.useState(false)
      const [installedItems, setInstalledItems] = React.useState([])
      const [uninstalling, setUninstalling] = React.useState('')
      const [pendingSlug, setPendingSlug] = React.useState('')
      const [detail, setDetail] = React.useState(null)
      const [detailContent, setDetailContent] = React.useState('')
      const [detailLoading, setDetailLoading] = React.useState(false)

      React.useEffect(() => {
        const controller = new AbortController()
        getJson(`${API}/categories`, controller.signal)
          .then((payload) => {
            const list = Array.isArray(payload.categories) ? payload.categories : []
            setCategories(list.filter((item) => item !== null && typeof item === 'object' && typeof item.key === 'string'))
            setCategoryError('')
          })
          .catch((error) => {
            if (controller.signal.aborted) return
            setCategoryError(messageOf(error))
          })
        return () => controller.abort()
      }, [revision])

      React.useEffect(() => {
        const controller = new AbortController()
        getJson(`${API}/installed?_=${Date.now()}`, controller.signal)
          .then((payload) => {
            const list = Array.isArray(payload.skills) ? payload.skills : []
            const next = {}
            for (const item of list) {
              if (item !== null && typeof item === 'object' && typeof item.slug === 'string') next[item.slug] = true
            }
            setInstalled(next)
            setInstalledItems(
              list.filter((item) => item !== null && typeof item === 'object' && typeof item.slug === 'string'),
            )
            setInstalledError('')
          })
          .catch((error) => {
            if (controller.signal.aborted) return
            setInstalledError(messageOf(error))
          })
        return () => controller.abort()
      }, [revision])

      React.useEffect(() => {
        const controller = new AbortController()
        setLoading(true)
        const query = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) })
        if (keyword !== '') query.set('keyword', keyword)
        if (category !== '') query.set('category', category)
        getJson(`${API}/skills?${query.toString()}`, controller.signal)
          .then((payload) => {
            const list = Array.isArray(payload.skills) ? payload.skills : []
            setSkills(list.filter((item) => item !== null && typeof item === 'object' && typeof item.slug === 'string'))
            setTotal(Number.isFinite(payload.total) ? payload.total : list.length)
            setListError('')
            setLoading(false)
          })
          .catch((error) => {
            if (controller.signal.aborted) return
            setSkills([])
            setTotal(0)
            setListError(messageOf(error))
            setLoading(false)
          })
        return () => controller.abort()
      }, [keyword, category, page, revision])

      const submitSearch = (event) => {
        event.preventDefault()
        setPage(1)
        setKeyword(input.trim())
      }

      const pickCategory = (key) => {
        setPage(1)
        setCategory(key)
      }

      const install = async (skill) => {
        setBusy(skill.slug)
        setNotice(null)
        try {
          const response = await fetch(`${API}/install`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({ slug: skill.slug, name: skill.name, version: skill.version, iconUrl: skill.iconUrl }),
          })
          const payload = await response.json().catch(() => null)
          const failed = !response.ok || (payload !== null && typeof payload === 'object' && payload.ok === false)
          if (failed) {
            const reason =
              payload !== null && typeof payload === 'object' && typeof payload.error === 'string'
                ? payload.error
                : `HTTP ${response.status}`
            throw new Error(reason)
          }
          setNotice({ kind: 'ok', text: t('notice.installed', { name: skill.name }) })
          setRevision((value) => value + 1)
        } catch (error) {
          setNotice({ kind: 'error', text: t('notice.installFailed', { message: messageOf(error) }) })
        } finally {
          setBusy('')
        }
      }

      const uninstall = async (skill) => {
        if (pendingSlug !== skill.slug) {
          setPendingSlug(skill.slug)
          window.setTimeout(() => {
            setPendingSlug((current) => (current === skill.slug ? '' : current))
          }, 4000)
          return
        }
        setPendingSlug('')
        setUninstalling(skill.slug)
        setNotice(null)
        try {
          const response = await fetch(`${API}/uninstall`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({ slug: skill.slug }),
          })
          const payload = await response.json().catch(() => null)
          const failed = !response.ok || (payload !== null && typeof payload === 'object' && payload.ok === false)
          if (failed) {
            const reason =
              payload !== null && typeof payload === 'object' && typeof payload.error === 'string'
                ? payload.error
                : `HTTP ${response.status}`
            throw new Error(reason)
          }
          setNotice({ kind: 'ok', text: t('notice.uninstalled', { name: skill.name }) })
          setRevision((value) => value + 1)
        } catch (error) {
          setNotice({ kind: 'error', text: t('notice.uninstallFailed', { message: messageOf(error) }) })
        } finally {
          setUninstalling('')
        }
      }

      const openDetail = React.useCallback((skill) => {
        setDetail(skill)
        setDetailContent('')
        setDetailLoading(true)
        const controller = new AbortController()
        getJson(`${API}/content?slug=${encodeURIComponent(skill.slug)}`, controller.signal)
          .then((payload) => {
            setDetailContent(typeof payload.content === 'string' ? payload.content : '')
          })
          .catch(() => {
            setDetailContent('')
          })
          .finally(() => {
            setDetailLoading(false)
          })
      }, [])

      const trySkill = async (skill) => {
        const text = `使用「${skill.name}」技能：`
        try {
          await navigator.clipboard.writeText(text)
          setNotice({ kind: 'ok', text: t('notice.copied', { name: skill.name }) })
          setDetail(null)
        } catch {
          setNotice({ kind: 'error', text: t('notice.copyFailed') })
        }
      }

      const installedCount = Object.keys(installed).length
      const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
      const chips = [{ key: '', label: t('category.all') }].concat(
        categories.map((item) => ({ key: item.key, label: typeof item.name === 'string' && item.name !== '' ? item.name : item.key })),
      )

      const header = h(
        'header',
        { className: 'sm-header' },
        h(
          'div',
          { className: 'sm-header-text' },
          h('h2', { className: 'sm-title' }, t('panel.title')),
          h('p', { className: 'sm-subtitle' }, t('panel.subtitle')),
        ),
        h(
          'div',
          { className: 'sm-header-side' },
          h(
            'button',
            {
              type: 'button',
              className: showInstalled ? 'sm-pill sm-pill-on' : 'sm-pill',
              'aria-pressed': showInstalled,
              title: t('action.toggleInstalled'),
              onClick: () => {
                setShowInstalled((value) => !value)
                setPage(1)
              },
            },
            t('metric.installed', { count: installedCount }),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'sm-ghost',
              onClick: () => {
                setRevision((value) => value + 1)
              },
            },
            t('action.refresh'),
          ),
        ),
      )

      const toolbar = h(
        'div',
        { className: 'sm-toolbar' },
        h(
          'form',
          { className: 'sm-search', onSubmit: submitSearch },
          h('input', {
            className: 'sm-search-input',
            type: 'search',
            value: input,
            placeholder: t('search.placeholder'),
            'aria-label': t('search.action'),
            onChange: (event) => setInput(event.currentTarget.value),
          }),
          h('button', { className: 'sm-search-button', type: 'submit' }, t('search.action')),
        ),
        h(
          'div',
          { className: 'sm-chips' },
          chips.map((chip) =>
            h(
              'button',
              {
                key: chip.key === '' ? '__all__' : chip.key,
                type: 'button',
                className: chip.key === category ? 'sm-chip sm-chip-active' : 'sm-chip',
                'aria-pressed': chip.key === category,
                onClick: () => pickCategory(chip.key),
              },
              chip.label,
            ),
          ),
        ),
      )

      const notices = []
      if (notice !== null) {
        notices.push(
          h(
            'div',
            { key: 'notice', className: notice.kind === 'ok' ? 'sm-notice sm-notice-ok' : 'sm-notice sm-notice-error' },
            h('span', { className: 'sm-notice-text' }, notice.text),
            h('button', { type: 'button', className: 'sm-link', onClick: () => setNotice(null) }, t('notice.dismiss')),
          ),
        )
      }
      if (categoryError !== '') {
        notices.push(h('div', { key: 'category-error', className: 'sm-notice sm-notice-error' }, t('error.categories', { message: categoryError })))
      }
      if (installedError !== '') {
        notices.push(h('div', { key: 'installed-error', className: 'sm-notice sm-notice-warn' }, t('error.installed', { message: installedError })))
      }

      const installedList = []
      const seenSlugs = new Set()
      for (const entry of installedItems) {
        if (entry === null || typeof entry !== 'object' || typeof entry.slug !== 'string') continue
        if (seenSlugs.has(entry.slug)) continue
        if (installed[entry.slug] !== true) continue
        seenSlugs.add(entry.slug)
        installedList.push(entry)
      }
      let body
      if (showInstalled) {
        body =
          installedList.length === 0
            ? h('div', { className: 'sm-state' }, t('state.noInstalled'))
            : h(
                'div',
                { className: 'sm-grid' },
                installedList.map((item) =>
                  h(SkillCard, {
                    key: item.slug,
                    skill: {
                      slug: item.slug,
                      name: typeof item.name === 'string' && item.name !== '' ? item.name : item.slug,
                      author:
                        typeof item.author === 'string' && item.author !== '' ? item.author : t('meta.localAuthor'),
                      description: typeof item.description === 'string' ? item.description : '',
                      downloads: typeof item.downloads === 'number' ? item.downloads : null,
                      version: typeof item.version === 'string' ? item.version : '',
                      iconUrl: typeof item.iconUrl === 'string' ? item.iconUrl : '',
                    },
                    installed,
                    busy: '',
                    onInstall: install,
                    onUninstall: uninstall,
                    uninstalling,
                    pendingSlug,
                    onOpen: openDetail,
                    t,
                  }),
                ),
              )
      } else if (loading) {
        body = h('div', { className: 'sm-state' }, t('state.loading'))
      } else if (listError !== '') {
        body = h('div', { className: 'sm-state sm-state-error' }, t('error.list', { message: listError }))
      } else if (skills.length === 0) {
        body = h('div', { className: 'sm-state' }, t('state.empty'))
      } else {
        const uniqueSkills = []
        const seenSkillSlugs = new Set()
        for (const item of skills) {
          if (item === null || typeof item !== 'object' || typeof item.slug !== 'string') continue
          if (seenSkillSlugs.has(item.slug)) continue
          seenSkillSlugs.add(item.slug)
          uniqueSkills.push(item)
        }
        body = h(
          'div',
          { className: 'sm-grid' },
          uniqueSkills.map((skill) => h(SkillCard, { key: skill.slug, skill, installed, busy, onInstall: install, onUninstall: uninstall, uninstalling, pendingSlug, onOpen: openDetail, t })),
        )
      }

      const pager =
        showInstalled || loading || listError !== '' || total <= PAGE_SIZE
          ? null
          : h(
              'footer',
              { className: 'sm-pager' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'sm-ghost',
                  disabled: page <= 1,
                  onClick: () => setPage((value) => Math.max(1, value - 1)),
                },
                t('pager.prev'),
              ),
              h('span', { className: 'sm-pager-info' }, t('pager.info', { page, pages: pageCount })),
              h(
                'button',
                {
                  type: 'button',
                  className: 'sm-ghost',
                  disabled: page >= pageCount,
                  onClick: () => setPage((value) => Math.min(pageCount, value + 1)),
                },
                t('pager.next'),
              ),
            )

      const countLine = showInstalled
        ? h('div', { className: 'sm-count' }, t('state.installedTotal', { count: installedList.length }))
        : listError !== '' || (loading && total === 0)
          ? null
          : h('div', { className: 'sm-count' }, t('state.total', { count: formatCount(total) }))

      return h(
        'div',
        { className: 'sm-root' },
        header,
        toolbar,
        notices.length === 0 ? null : h('div', { className: 'sm-notices' }, notices),
        countLine,
        body,
        pager,
        detail === null
          ? null
          : h(DetailPanel, {
              skill: detail,
              content: detailContent,
              loading: detailLoading,
              t,
              installed,
              onClose: () => {
                setDetail(null)
              },
              onTry: trySkill,
              onInstall: install,
              onUninstall: uninstall,
            }),
      )
    }

    function SidebarIcon(props) {
      const size = props !== null && typeof props === 'object' && Number.isFinite(props.size) ? props.size : 20
      return h(
        'svg',
        {
          className: 'sm-side-icon',
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
        h('path', { d: 'M4.2 9.4h15.6l-.9 9.2a2 2 0 0 1-2 1.8H7.1a2 2 0 0 1-2-1.8z' }),
        h('path', { d: 'M8.6 9.4V7.6a3.4 3.4 0 0 1 6.8 0v1.8' }),
        h('path', { d: 'M9.4 13.4h5.2' }),
      )
    }

    const CSS = `
.sm-root{box-sizing:border-box;display:flex;flex-direction:column;gap:14px;height:100%;padding:24px 28px 28px;overflow-y:auto;color:var(--dsw-alias-label-primary);font-size:14px;line-height:22px}
.sm-header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}
.sm-header-text{display:flex;flex-direction:column;gap:2px;min-width:0}
.sm-title{margin:0;font-size:20px;line-height:28px;font-weight:600}
.sm-subtitle{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.sm-header-side{display:flex;align-items:center;gap:8px}
.sm-pill{border:none;cursor:pointer;font:inherit;border-radius:999px;padding:3px 10px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-module-platform)}
.sm-pill:hover{color:var(--dsw-alias-label-primary)}
.sm-pill-on{color:var(--dsw-alias-label-primary);box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-selected)}
.sm-toolbar{display:flex;flex-direction:column;gap:10px}
.sm-search{display:flex;gap:8px;max-width:560px}
.sm-search-input{flex:1;min-width:0;box-sizing:border-box;height:34px;padding:0 12px;border-radius:var(--dsw-radius-sm);border:.5px solid var(--dsw-alias-border-l4);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;outline:none}
.sm-search-input::placeholder{color:var(--dsw-alias-label-caption)}
.sm-search-input:focus{border-color:var(--dsw-alias-border-selected)}
.sm-search-button{height:34px;padding:0 14px;border-radius:var(--dsw-radius-sm);border:none;cursor:pointer;font:inherit;font-size:13px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-module-platform)}
.sm-chips{display:flex;flex-wrap:wrap;gap:6px}
.sm-chip{box-sizing:border-box;height:28px;padding:0 12px;border-radius:999px;border:.5px solid var(--dsw-alias-border-l4);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font:inherit;font-size:12px;line-height:26px}
.sm-chip:hover{border-color:var(--dsw-alias-border-selected);color:var(--dsw-alias-label-primary)}
.sm-chip-active{border-color:var(--dsw-alias-border-selected);background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-primary);font-weight:500}
.sm-notices{display:flex;flex-direction:column;gap:6px}
.sm-notice{display:flex;align-items:center;gap:12px;justify-content:space-between;border-radius:var(--dsw-radius-sm);padding:8px 12px;font-size:12px;line-height:18px;border:.5px solid var(--dsw-alias-border-l2)}
.sm-notice-ok{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.sm-notice-warn{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary)}
.sm-notice-error{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.sm-notice-text{min-width:0;overflow:hidden;text-overflow:ellipsis}
.sm-link{border:none;background:transparent;cursor:pointer;font:inherit;font-size:12px;color:var(--dsw-alias-label-tertiary);padding:0}
.sm-link:hover{color:var(--dsw-alias-label-primary)}
.sm-count{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.sm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(248px,1fr));gap:12px}
.sm-card{box-sizing:border-box;display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:var(--dsw-radius-md);border:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1)}
.sm-card:hover{border-color:var(--dsw-alias-border-l4)}
.sm-card-head{display:flex;align-items:center;gap:10px;min-width:0}
.sm-avatar{position:relative;flex:none;width:${ICON_SIZE}px;height:${ICON_SIZE}px;border-radius:var(--dsw-radius-sm);background:linear-gradient(135deg,hsl(var(--sm-hue) 58% 52%),hsl(calc(var(--sm-hue) + 42) 62% 42%));display:flex;align-items:center;justify-content:center;overflow:hidden}
.sm-avatar-letter{font-size:15px;font-weight:600;color:#fff}
.sm-avatar-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:inherit;background:var(--dsw-alias-bg-module-platform)}
.sm-card-titles{display:flex;flex-direction:column;min-width:0;gap:1px}
.sm-card-name{font-size:13px;line-height:20px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sm-card-source{margin-left:2px;font-size:11px;font-weight:400;color:var(--dsw-alias-label-caption)}
.sm-card-author{font-size:11px;line-height:16px;color:var(--dsw-alias-label-caption);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sm-card-desc{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:36px}
.sm-card-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:auto}
.sm-metric{display:inline-flex;align-items:center;gap:4px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.sm-install{height:26px;padding:0 12px;border-radius:999px;border:none;cursor:pointer;font:inherit;font-size:12px;line-height:26px;color:var(--dsw-alias-bg-layer-1);background:var(--dsw-alias-label-primary)}
.sm-install:disabled{opacity:.55;cursor:default}
.sm-tag{height:26px;padding:0 10px;border-radius:999px;font-size:12px;line-height:26px;color:var(--dsw-alias-label-tertiary);background:var(--dsw-alias-bg-module-platform)}
.sm-uninstall{height:26px;padding:0 12px;border-radius:999px;cursor:pointer;font:inherit;font-size:12px;line-height:24px;color:var(--dsw-alias-label-secondary);background:transparent;border:.5px solid var(--dsw-alias-border-l2)}
.sm-uninstall:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l3)}
.sm-uninstall:disabled{opacity:.55;cursor:default}
.sm-uninstall-armed{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-primary)}
.sm-state{padding:40px 0;text-align:center;font-size:13px;color:var(--dsw-alias-label-tertiary)}
.sm-state-error{color:var(--dsw-alias-label-primary)}
.sm-pager{display:flex;align-items:center;justify-content:center;gap:14px;padding:4px 0 8px}
.sm-pager-info{font-size:12px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.sm-ghost{height:30px;padding:0 14px;border-radius:999px;border:.5px solid var(--dsw-alias-border-l4);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font:inherit;font-size:12px;line-height:28px}
.sm-ghost:hover:not(:disabled){border-color:var(--dsw-alias-border-selected);color:var(--dsw-alias-label-primary)}
.sm-ghost:disabled{opacity:.45;cursor:default}
.sm-side-icon{display:block}
.sm-card-clickable{cursor:pointer;transition:box-shadow .16s ease,transform .16s ease}
.sm-card-clickable:hover{box-shadow:0 0 0 .5px var(--dsw-alias-border-selected),0 6px 18px rgba(0,0,0,.12)}
.sm-mask{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,.45)}
.sm-modal{box-sizing:border-box;display:flex;flex-direction:column;gap:14px;width:min(680px,100%);max-height:min(760px,90vh);overflow-y:auto;padding:22px 24px 20px;border-radius:16px;background:var(--dsw-alias-bg-module-platform);box-shadow:0 18px 50px rgba(0,0,0,.35)}
.sm-modal-head{display:flex;align-items:center;gap:12px}
.sm-modal-titles{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.sm-modal-name{margin:0;font-size:17px;line-height:24px;font-weight:600}
.sm-modal-author{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.sm-modal-close{border:none;background:transparent;cursor:pointer;font-size:20px;line-height:20px;color:var(--dsw-alias-label-tertiary);padding:4px 6px;border-radius:8px}
.sm-modal-close:hover{color:var(--dsw-alias-label-primary)}
.sm-modal-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.sm-try{border:none;cursor:pointer;font:inherit;border-radius:999px;padding:7px 18px;font-size:13px;font-weight:500;color:#fff;background:linear-gradient(135deg,#2f7cf6,#5b5bd6)}
.sm-try:hover{filter:brightness(1.06)}
.sm-modal-meta{display:flex;align-items:center;gap:18px;flex-wrap:wrap;padding:10px 0;border-top:.5px solid var(--dsw-alias-border-secondary);border-bottom:.5px solid var(--dsw-alias-border-secondary);font-size:12px;color:var(--dsw-alias-label-secondary)}
.sm-modal-desc{margin:0;font-size:13px;line-height:21px;color:var(--dsw-alias-label-secondary)}
.sm-modal-section{display:flex;flex-direction:column;gap:8px}
.sm-modal-h3{margin:0;font-size:13px;line-height:20px;font-weight:600;color:var(--dsw-alias-label-primary)}
.sm-modal-hint{margin:0;font-size:12px;color:var(--dsw-alias-label-tertiary)}
.sm-modal-pre{margin:0;padding:14px 16px;border-radius:10px;background:var(--dsw-alias-bg-base);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:19px;white-space:pre-wrap;word-break:break-word;max-height:320px;overflow:auto;color:var(--dsw-alias-label-secondary)}
.sm-modal-id{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:var(--dsw-alias-label-tertiary);word-break:break-all}
`

    function ensureStyles() {
      if (typeof document === 'undefined') return () => {}
      const marker = 'skill-market-panel'
      const existing = document.querySelector(`style[data-plugin-css="${marker}"]`)
      if (existing !== null) return () => {}
      const tag = document.createElement('style')
      tag.dataset.plugin = '@dsh-local/view-25e475c1-3ab1-47c1-bb94-8947498c3bed'
      tag.dataset.pluginCss = marker
      tag.textContent = CSS
      document.head.appendChild(tag)
      return () => {
        tag.remove()
      }
    }

    const inject = ['locale', 'slots']

    function apply(ctx) {
      ctx.effect(ensureStyles, 'skill-market: styles')
      ctx.effect(
        () => ctx.locale.register(NS, { zh: ZH, en: EN }),
        'skill-market: dictionaries',
      )
      const sidebarLabel = () => {
        try {
          const value = ctx.locale.bind(NS)('panel.title')
          if (typeof value === 'string' && value !== '' && value !== 'panel.title' && value.indexOf(NS) < 0) return value
        } catch {
          // 落到内置中文。
        }
        return ZH['panel.title']
      }
      ctx.effect(
        () =>
          ctx.slots.inject('main', () =>
            ctx.slots.register(
              { name: 'main', key: PANEL_ID, locale: NS, inject: () => ({ t: ctx.locale.bind(NS) }) },
              MarketPage,
            ),
          ),
        'skill-market: main panel',
      )
      ctx.effect(
        () =>
          ctx.slots.inject('sidebar.panellist', () =>
            ctx.slots.register(
              { name: 'sidebar.panellist', id: PANEL_ID, order: PANEL_ORDER, label: sidebarLabel, locale: NS },
              SidebarIcon,
            ),
          ),
        'skill-market: sidebar entry',
      )
    }

    exports.inject = inject
    exports.apply = apply
    return module.exports
  },
})
