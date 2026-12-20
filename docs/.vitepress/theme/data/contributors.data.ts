import { readFileSync } from 'node:fs'
import { defineLoader } from 'vitepress'

export interface Contributor {
  name: string
  img: string
  url: string
}

declare const data: Contributor[]
export { data }

interface GitHubRepo {
  name: string
  fork: boolean
}

interface GitHubContributor {
  login: string
  type: string
  avatar_url: string
  html_url: string
  contributions: number
}

const ORG = 'ChatLunaLab'
const EXCLUDED_REPOS = new Set(['doc-v1'])
const TIMEOUT_MS = 8000

function loadFallback(): Contributor[] {
  const raw = readFileSync(new URL('./contributors.fallback.json', import.meta.url), 'utf8')
  return JSON.parse(raw) as Contributor[]
}

async function fetchJson<T>(url: string, headers: Record<string, string>): Promise<T | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url, { headers, signal: controller.signal })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function fetchOrgContributors(): Promise<Contributor[] | null> {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN
  const headers: Record<string, string> = {
    'User-Agent': 'chatluna-docs',
    Accept: 'application/vnd.github+json',
  }
  if (token) headers.Authorization = `Bearer ${token}`

  const repos = await fetchJson<GitHubRepo[]>(
    `https://api.github.com/orgs/${ORG}/repos?type=public&per_page=100`,
    headers,
  )
  if (!Array.isArray(repos) || repos.length === 0) return null

  const targets = repos.filter((r) => !r.fork && !EXCLUDED_REPOS.has(r.name)).map((r) => r.name)
  const merged = new Map<string, Contributor & { contributions: number }>()

  const results = await Promise.all(
    targets.map((repo) =>
      fetchJson<GitHubContributor[]>(
        `https://api.github.com/repos/${ORG}/${repo}/contributors?per_page=100`,
        headers,
      ),
    ),
  )

  for (const list of results) {
    if (!Array.isArray(list)) continue
    for (const user of list) {
      if (user.type !== 'User' || user.login.endsWith('[bot]')) continue
      const existing = merged.get(user.login)
      if (existing) {
        existing.contributions += user.contributions
      } else {
        const sep = user.avatar_url.includes('?') ? '&' : '?'
        merged.set(user.login, {
          name: user.login,
          img: `${user.avatar_url}${sep}s=120`,
          url: user.html_url,
          contributions: user.contributions,
        })
      }
    }
  }

  if (merged.size === 0) return null

  return [...merged.values()]
    .sort((a, b) => b.contributions - a.contributions)
    .map(({ name, img, url }) => ({ name, img, url }))
}

export default defineLoader({
  async load(): Promise<Contributor[]> {
    const live = await fetchOrgContributors()
    return live ?? loadFallback()
  },
})
