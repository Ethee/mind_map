// ABOUTME: Shared TypeScript types mirroring the Go backend's JSON for tree nodes and file content.
// ABOUTME: Single source of truth for the API client, layout, scene, and UI modules.
export type NodeType = 'dir' | 'file'

export interface TreeNode {
  name: string
  path: string
  type: NodeType
  size: number
  ext: string
  children?: TreeNode[]
}

export type FileKind = 'text' | 'markdown' | 'image' | 'binary'

export interface FileContent {
  name: string
  path: string
  ext: string
  size: number
  mime: string
  kind: FileKind
  text?: string
}

export interface AppConfig {
  defaultRoot: string
}
