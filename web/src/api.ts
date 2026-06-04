// ABOUTME: Thin client for the Go backend API (config, tree, file content, raw bytes).
// ABOUTME: All requests are same-origin under /api; non-OK responses throw with the body text.
import type { AppConfig, FileContent, TreeNode } from './types'

export interface LoadOptions {
  root?: string
  hidden?: boolean
  ignored?: boolean
}

async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`${res.status} ${res.statusText}${detail ? `: ${detail.trim()}` : ''}`)
  }
  return (await res.json()) as T
}

export function fetchConfig(): Promise<AppConfig> {
  return getJSON<AppConfig>('/api/config')
}

export function fetchTree(opts: LoadOptions): Promise<TreeNode> {
  const params = new URLSearchParams()
  if (opts.root) params.set('root', opts.root)
  if (opts.hidden) params.set('hidden', '1')
  if (opts.ignored) params.set('ignored', '1')
  return getJSON<TreeNode>(`/api/tree?${params.toString()}`)
}

export function fetchFile(path: string, root?: string): Promise<FileContent> {
  const params = new URLSearchParams({ path })
  if (root) params.set('root', root)
  return getJSON<FileContent>(`/api/file?${params.toString()}`)
}

export function rawUrl(path: string, root?: string): string {
  const params = new URLSearchParams({ path })
  if (root) params.set('root', root)
  return `/api/raw?${params.toString()}`
}
