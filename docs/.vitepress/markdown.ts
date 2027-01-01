import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, posix } from 'node:path'
import matter from 'gray-matter'
import MarkdownIt from 'markdown-it'
import TurndownService from 'turndown'
import type { Plugin } from 'vite'
import type { DefaultTheme, SiteConfig } from 'vitepress'
import { removeTwoslashNotations } from '../../examples/twoslash'

const parser = new MarkdownIt({ html: true })
const html = new TurndownService({ headingStyle: 'atx' }).remove(['script', 'style'])
html.addRule('message', {
  filter: node => node.nodeName === 'CHAT-MESSAGE',
  replacement: (text, node) => '\n\n**' + node.getAttribute('nickname') + '** ' + text.trim() + '\n\n',
})
html.addRule('card', {
  filter: node => node.classList.contains('doc-card'),
  replacement: (content, node) => {
    const [title, description] = content.trim().split(/\n+/)
    return '\n- [' + title + '](' + node.getAttribute('href') + ') ' + description + '\n'
  },
})

// Keep links useful when the document is copied into a conversation or a local file.
function prose(text: string, url: URL) {
  return text
    .replace(/^(#{1,6} .+?)[ \t]+\{#[^}]+\}[ \t]*$/gm, '$1')
    .replace(/<Badge [^>]*text="([^"]+)"[^>]*\/>/g, '($1)')
    .replace(/^:::[ \t]*([\w-]*)[ \t]*(.*)$/gm, (_, kind, title) => {
      if (!kind || kind === 'code-group') return ''
      return title ? '**' + title + '**\n' : '> [!' + kind.toUpperCase() + ']\n'
    })
    .replace(/\n{3,}/g, '\n\n')
    .replace(/(`+).*?\1|(?<!\\)\]\(([^\s)]+)\)/g, (match, code, href) => {
      if (code || /^(?:[\w+.-]+:|\/\/)/.test(href)) return match
      const link = new URL(href, url)
      if (link.pathname.endsWith('/')) link.pathname += 'index.md'
      if (!posix.extname(link.pathname)) link.pathname += '.md'
      // Explicit VitePress heading IDs belong to the rendered page.
      link.pathname = link.pathname.replace(/\.(?:html|md)$/, link.hash ? '.html' : '.md')
      return '](' + link.href + ')'
    })
}

async function article(site: SiteConfig, file: string, url: URL) {
  const path = join(site.srcDir, file)
  const { content, data } = matter(await readFile(path, 'utf8'))
  const source = content.replace(/\r\n/g, '\n')
    .replace(/^<chat-panel>[\s\S]*?^<\/chat-panel>/gm, panel => '\n' + html.turndown(panel) + '\n')
  const lines = source.split('\n')
  const parts: string[] = []
  if (data.layout === 'home') {
    parts.push('# ' + site.site.title, data.description ?? data.hero?.tagline ?? site.site.description)
    for (const { text, link } of data.hero?.actions ?? []) parts.push(prose('[' + text + '](' + link + ')', url))
    for (const { title, details } of data.features ?? []) parts.push('## ' + title, details)
  }
  let offset = 0
  // Use Markdown's own fence boundaries so examples containing Markdown stay verbatim.
  for (const token of parser.parse(source, {})) {
    if (!token.map || (token.type !== 'fence' && token.type !== 'html_block')) continue
    const [start, end] = token.map
    parts.push(prose(lines.slice(offset, start).join('\n'), url).trim())
    offset = end
    if (token.type === 'html_block') {
      parts.push(prose(html.turndown(token.content).replace(/\)\[/g, ') ['), url))
      continue
    }
    const language = token.info.match(/^[\w+-]+/)?.[0] ?? ''
    const label = token.info.match(/\[(.+)\]$/)?.[1]
    if (label) parts.push('**' + label + '**')
    const code = token.info.includes('twoslash') ? removeTwoslashNotations(token.content) : token.content
    parts.push(token.markup + language + '\n' + code.trimEnd() + '\n' + token.markup)
  }
  parts.push(prose(lines.slice(offset).join('\n'), url).trim())
  let markdown = parts.filter(Boolean).join('\n\n') + '\n'
  // The v1 guide includes three preset files from the public resources directory.
  for (const [line, name] of markdown.matchAll(/^<<< (?:\.\.\/)+public\/resources\/([\w.-]+\.yml)$/gm)) {
    const yaml = await readFile(join(site.publicDir, 'resources', name), 'utf8')
    markdown = markdown.replace(line, () => '```yaml\n' + yaml.trimEnd() + '\n```')
  }
  return markdown
}

const sections: Record<string, string> = {
  manual: '使用手册',
  guide: '开发指南',
  architecture: '系统架构',
  api: 'API 参考',
  releases: '更新日志',
  about: '更多',
  en: 'English',
  development: '开发文档',
  ecosystem: '插件生态',
}

function orderedPages(site: SiteConfig) {
  const files = new Map(site.pages.map(file => [site.rewrites.map[file] || file, file]))
  const order = new Set(['index.md'])
  function visit(items: DefaultTheme.SidebarItem[]) {
    for (const item of items) {
      if (item.link) {
        const route = item.link.slice(1).replace(/\/$/, '/index').replace(/\.(md|html)$/, '') + '.md'
        if (files.has(route)) order.add(route)
      }
      if (item.items) visit(item.items)
    }
  }
  for (const items of Object.values<DefaultTheme.SidebarItem[]>(site.site.themeConfig.sidebar)) visit(items)
  for (const locale of Object.values(site.site.locales)) {
    for (const items of Object.values<DefaultTheme.SidebarItem[]>(locale.themeConfig?.sidebar ?? {})) visit(items)
  }
  for (const route of files.keys()) order.add(route)
  return Array.from(order, route => ({ route, file: files.get(route)! }))
}

async function documents(site: SiteConfig, origin: string) {
  const pages = await Promise.all(orderedPages(site).map(async ({ route, file }) => {
    const url = new URL('/' + route, origin)
    const content = await article(site, file, url)
    return { route, url, content }
  }))
  const files = new Map(pages.map(page => [page.route, page.content]))
  const index = ['# ' + site.site.title, '', '> ' + site.site.description, '', '## 完整文档', '',
    '- [离线全文](' + origin + '/llms-full.txt)']
  const full: string[] = []
  let section = 'index.md'
  for (const { route, url, content } of pages) {
    const group = route.split('/')[0]
    if (section !== group) {
      section = group
      const title = group === 'guide' && site.rewrites.map['v1/index.md'] ? '使用指南' : sections[group]
      index.push('', '## ' + (title ?? group), '')
    }
    const title = content.match(/^# (.+)$/m)?.[1] ?? route
    index.push('- [' + title + '](' + url.href + ')')
    full.push(content.trimEnd() + '\n\n<' + url.href + '>')
    // Support both /guide/index.md and the short form /guide.md.
    const alias = route.replace(/\/index\.md$/, '.md')
    if (!files.has(alias)) files.set(alias, content)
  }
  files.set('llms.txt', index.join('\n') + '\n')
  files.set('llms-full.txt', full.join('\n\n---\n\n') + '\n')
  return files
}

export async function writeMarkdown(site: SiteConfig, origin: string) {
  const files = await documents(site, origin)
  await Promise.all(Array.from(files, async ([route, content]) => {
    const path = join(site.outDir, route)
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, content)
  }))
}

export function serveMarkdown(origin: string): Plugin {
  return {
    name: 'chatluna:markdown',
    apply: 'serve',
    configureServer(server) {
      const site = server.config.vitepress!
      let cache: ReturnType<typeof documents> | undefined
      server.watcher.on('all', (_, path) => {
        if (/\.(md|yml)$/.test(path)) cache = undefined
      })
      server.middlewares.use(async (req, res, next) => {
        // VitePress rewrites v1 URLs to source paths before this middleware runs.
        const [path, query = ''] = (req.originalUrl || req.url || '').split('?')
        if (!/(?:\.md|\/llms(?:-full)?\.txt)$/.test(path)) return next()
        // VitePress loads the page itself as a JavaScript module via *.md?import&t=...
        if (req.headers['sec-fetch-dest'] === 'script' || /(?:^|&)(?:import|raw|vue|url)\b/.test(query)) return next()
        try {
          cache ??= documents(site, origin)
          const content = (await cache).get(path.slice(1))
          if (content === undefined) {
            res.statusCode = 404
            res.end('Not Found')
            return
          }
          res.setHeader('Content-Type', path.endsWith('.md') ? 'text/markdown; charset=utf-8' : 'text/plain; charset=utf-8')
          res.end(content)
        } catch (error) {
          cache = undefined
          next(error)
        }
      })
    },
  }
}
