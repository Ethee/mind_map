// ABOUTME: Tests node color resolution: directories, extension match, extensionless name match, fallback.
import { describe, it, expect } from 'vitest'
import type { TreeNode } from './types'
import { nodeColor } from './encode'

function file(name: string, ext: string): TreeNode {
  return { name, path: `/${name}`, type: 'file', size: 1, ext }
}

describe('nodeColor', () => {
  it('colors directories with the folder color', () => {
    const dir: TreeNode = { name: 'src', path: '/src', type: 'dir', size: 0, ext: '', children: [] }
    expect(nodeColor(dir)).toBe('#e0a030')
  })

  it('maps known extensions to their convention color', () => {
    expect(nodeColor(file('main.go', 'go'))).toBe('#00add8')
    expect(nodeColor(file('app.tsx', 'tsx'))).toBe('#3178c6')
    expect(nodeColor(file('index.js', 'js'))).toBe('#f1e05a')
  })

  it('colors well-known extensionless files by name', () => {
    expect(nodeColor(file('Dockerfile', ''))).toBe('#384d54')
    expect(nodeColor(file('Makefile', ''))).toBe('#427819')
  })

  it('falls back to the default color for unknown types', () => {
    expect(nodeColor(file('mystery.qwerty', 'qwerty'))).toBe('#9aa0a6')
    expect(nodeColor(file('noext', ''))).toBe('#9aa0a6')
  })
})
