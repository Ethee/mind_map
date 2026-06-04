// ABOUTME: Vitest suite for the radial-sphere layout — verifies shells, counts, and finite coordinates.
// ABOUTME: Pure node tests (no three.js/DOM) covering root placement, fan-out, and deep/wide trees.
import { describe, it, expect } from 'vitest'
import type { TreeNode } from './types'
import { computeLayout, type Vec3 } from './layout'

function dir(name: string, path: string, children: TreeNode[]): TreeNode {
  return { name, path, type: 'dir', size: 0, ext: '', children }
}

function file(name: string, path: string, ext = 'txt', size = 10): TreeNode {
  return { name, path, type: 'file', size, ext }
}

function magnitude(v: Vec3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z)
}

function isFinite3(v: Vec3): boolean {
  return Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z)
}

function countNodes(node: TreeNode): number {
  let total = 1
  for (const child of node.children ?? []) total += countNodes(child)
  return total
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z
}

function normalized(v: Vec3): Vec3 {
  const len = magnitude(v)
  return { x: v.x / len, y: v.y / len, z: v.z / len }
}

describe('computeLayout', () => {
  it('places the root at the origin with depth 0', () => {
    const root = dir('root', '/', [file('a.txt', '/a.txt')])
    const { byPath } = computeLayout(root)
    const rootLayout = byPath.get('/')
    expect(rootLayout).toBeDefined()
    expect(rootLayout!.depth).toBe(0)
    expect(rootLayout!.parent).toBeNull()
    expect(rootLayout!.position).toEqual({ x: 0, y: 0, z: 0 })
  })

  it('produces a node count equal to the total tree node count', () => {
    const root = dir('root', '/', [
      dir('src', '/src', [file('a.ts', '/src/a.ts'), file('b.ts', '/src/b.ts')]),
      dir('docs', '/docs', [file('readme.md', '/docs/readme.md')]),
      file('top.txt', '/top.txt'),
    ])
    const { nodes, byPath } = computeLayout(root)
    expect(nodes.length).toBe(countNodes(root))
    expect(byPath.size).toBe(countNodes(root))
  })

  it('places every non-root node on its shell at radius depth*shellSpacing', () => {
    const shellSpacing = 14
    const root = dir('root', '/', [
      dir('src', '/src', [
        file('a.ts', '/src/a.ts'),
        dir('inner', '/src/inner', [file('deep.ts', '/src/inner/deep.ts')]),
      ]),
      dir('docs', '/docs', [file('readme.md', '/docs/readme.md')]),
    ])
    const { nodes } = computeLayout(root, shellSpacing)
    for (const layout of nodes) {
      if (layout.depth === 0) continue
      expect(magnitude(layout.position)).toBeCloseTo(layout.depth * shellSpacing, 6)
    }
  })

  it('honors a custom shellSpacing', () => {
    const shellSpacing = 25
    const root = dir('root', '/', [file('a.txt', '/a.txt')])
    const { byPath } = computeLayout(root, shellSpacing)
    const child = byPath.get('/a.txt')!
    expect(magnitude(child.position)).toBeCloseTo(shellSpacing, 6)
  })

  it('gives a node with N children N distinct, finite positions', () => {
    const childCount = 12
    const children: TreeNode[] = []
    for (let i = 0; i < childCount; i++) {
      children.push(file(`f${i}.txt`, `/f${i}.txt`))
    }
    const root = dir('root', '/', children)
    const { nodes } = computeLayout(root)

    const childPositions = nodes
      .filter((layout) => layout.depth === 1)
      .map((layout) => layout.position)
    expect(childPositions.length).toBe(childCount)

    for (const position of childPositions) {
      expect(isFinite3(position)).toBe(true)
    }

    const keys = new Set(childPositions.map((p) => `${p.x},${p.y},${p.z}`))
    expect(keys.size).toBe(childCount)
  })

  it('produces finite coordinates for a deep single-chain tree', () => {
    let leaf: TreeNode = file('leaf.txt', '/n0/n1/n2/n3/n4/n5/n6/n7/leaf.txt')
    let path = '/n0/n1/n2/n3/n4/n5/n6/n7'
    for (let i = 7; i >= 0; i--) {
      const current: TreeNode = dir(`n${i}`, path, [leaf])
      leaf = current
      path = path.slice(0, path.lastIndexOf('/')) || '/'
    }
    const root = dir('root', '/', [leaf])
    const { nodes } = computeLayout(root)
    expect(nodes.length).toBe(countNodes(root))
    for (const layout of nodes) {
      expect(isFinite3(layout.position)).toBe(true)
    }
  })

  it('produces finite coordinates for a wide, bushy tree', () => {
    const branches: TreeNode[] = []
    for (let b = 0; b < 6; b++) {
      const leaves: TreeNode[] = []
      for (let l = 0; l < 20; l++) {
        leaves.push(file(`f${b}_${l}.dat`, `/b${b}/f${b}_${l}.dat`, 'dat', l * 100))
      }
      branches.push(dir(`b${b}`, `/b${b}`, leaves))
    }
    const root = dir('root', '/', branches)
    const { nodes, edges } = computeLayout(root)

    expect(nodes.length).toBe(countNodes(root))
    expect(edges.length).toBe(countNodes(root) - 1)
    for (const layout of nodes) {
      expect(isFinite3(layout.position)).toBe(true)
    }
    for (const [from, to] of edges) {
      expect(isFinite3(from)).toBe(true)
      expect(isFinite3(to)).toBe(true)
    }
  })

  it('builds edges from parent position to each child position', () => {
    const root = dir('root', '/', [
      dir('src', '/src', [file('a.ts', '/src/a.ts')]),
    ])
    const { byPath, edges } = computeLayout(root)
    const src = byPath.get('/src')!
    const childEdge = edges.find(
      ([, to]) => to.x === byPath.get('/src/a.ts')!.position.x,
    )
    expect(childEdge).toBeDefined()
    expect(childEdge![0]).toEqual(src.position)
  })

  it('keeps the byPath map entries pointing at the same nodes as nodes[]', () => {
    const root = dir('root', '/', [
      dir('src', '/src', [file('a.ts', '/src/a.ts')]),
      file('b.ts', '/b.ts'),
    ])
    const { nodes, byPath } = computeLayout(root)
    for (const layout of nodes) {
      expect(byPath.get(layout.node.path)).toBe(layout)
    }
  })

  it('fans every child strictly outward from its parent', () => {
    const buildBranchy = (depth: number, fanout: number, prefix: string): TreeNode => {
      if (depth === 0) return file(`${prefix}.dat`, `/${prefix}.dat`, 'dat', 5000)
      const children: TreeNode[] = []
      for (let i = 0; i < fanout; i++) {
        children.push(buildBranchy(depth - 1, fanout, `${prefix}_${i}`))
      }
      return dir(`d${prefix}`, `/${prefix}`, children)
    }

    const branches: TreeNode[] = []
    for (let b = 0; b < 6; b++) branches.push(buildBranchy(3, 4, `b${b}`))
    const root = dir('root', '/', branches)

    // Every child below depth 1 must move farther from the origin along its parent's
    // outward direction — the edge to it has a positive dot with the parent's radial
    // axis — so subtrees open away from the center instead of folding back inward.
    const { nodes } = computeLayout(root)
    for (const layout of nodes) {
      const parent = layout.parent
      if (!parent || parent.depth === 0) continue
      const outwardRadial = normalized(parent.position)
      const edge = normalized({
        x: layout.position.x - parent.position.x,
        y: layout.position.y - parent.position.y,
        z: layout.position.z - parent.position.z,
      })
      expect(dot(edge, outwardRadial)).toBeGreaterThan(0)
    }
  })

  it('places hundreds of siblings on their shell as distinct directions', () => {
    const shellSpacing = 14
    const wideLeaves = (count: number, base: string): TreeNode[] => {
      const leaves: TreeNode[] = []
      for (let i = 0; i < count; i++) {
        leaves.push(file(`f${i}.dat`, `${base}/f${i}.dat`, 'dat', 9000))
      }
      return leaves
    }

    const fullSphere = dir('root', '/', wideLeaves(400, ''))
    const cap = dir('root', '/', [dir('big', '/big', wideLeaves(400, '/big'))])

    for (const [root, depth] of [
      [fullSphere, 1],
      [cap, 2],
    ] as Array<[TreeNode, number]>) {
      const siblings = computeLayout(root, shellSpacing).nodes.filter((n) => n.depth === depth)
      expect(siblings.length).toBe(400)
      const keys = new Set<string>()
      for (const sibling of siblings) {
        expect(magnitude(sibling.position)).toBeCloseTo(depth * shellSpacing, 6)
        keys.add(
          `${sibling.position.x.toFixed(4)},${sibling.position.y.toFixed(4)},${sibling.position.z.toFixed(4)}`,
        )
      }
      expect(keys.size).toBe(400)
    }
  })

  it('places a lone child directly on its parent outward radial axis', () => {
    let leaf: TreeNode = file('leaf.txt', '/a/b/c/d/leaf.txt')
    let path = '/a/b/c/d'
    for (let i = 0; i < 4; i++) {
      leaf = dir(`level${i}`, path, [leaf])
      path = path.slice(0, path.lastIndexOf('/')) || '/'
    }
    const root = dir('root', '/', [leaf])

    const { nodes } = computeLayout(root)
    for (const layout of nodes) {
      const parent = layout.parent
      if (!parent || parent.depth === 0) continue
      const outwardRadial = normalized(parent.position)
      const edge = normalized({
        x: layout.position.x - parent.position.x,
        y: layout.position.y - parent.position.y,
        z: layout.position.z - parent.position.z,
      })
      expect(dot(edge, outwardRadial)).toBeGreaterThan(0.999)
    }
  })

  it('reports the deepest depth in the tree', () => {
    const root = dir('root', '/', [
      dir('a', '/a', [dir('b', '/b', [file('deep.txt', '/a/b/deep.txt')])]),
      file('shallow.txt', '/shallow.txt'),
    ])
    expect(computeLayout(root).maxDepth).toBe(3)
  })

  it('clusters each child one step from its own parent in moons mode', () => {
    const folderSpacing = 14
    const leafSpacing = 8
    const root = dir('root', '/', [
      dir('src', '/src', [
        file('a.ts', '/src/a.ts'),
        dir('inner', '/src/inner', [file('deep.ts', '/src/inner/deep.ts')]),
      ]),
      file('top.txt', '/top.txt'),
    ])
    const { nodes } = computeLayout(root, folderSpacing, leafSpacing, 'moons')
    for (const layout of nodes) {
      const parent = layout.parent
      if (!parent) continue
      const step = layout.node.type === 'dir' ? folderSpacing : leafSpacing
      const fromParent = magnitude({
        x: layout.position.x - parent.position.x,
        y: layout.position.y - parent.position.y,
        z: layout.position.z - parent.position.z,
      })
      expect(fromParent).toBeCloseTo(step, 6)
    }
  })

  it('keeps every moon at least as far from the origin as its parent', () => {
    const branches: TreeNode[] = []
    for (let b = 0; b < 5; b++) {
      const leaves: TreeNode[] = []
      for (let l = 0; l < 8; l++) leaves.push(file(`f${b}_${l}.dat`, `/b${b}/f${b}_${l}.dat`))
      branches.push(dir(`b${b}`, `/b${b}`, leaves))
    }
    const root = dir('root', '/', branches)
    const { nodes } = computeLayout(root, 14, 14, 'moons')
    for (const layout of nodes) {
      expect(isFinite3(layout.position)).toBe(true)
      const parent = layout.parent
      if (!parent) continue
      expect(magnitude(layout.position)).toBeGreaterThanOrEqual(magnitude(parent.position) - 1e-6)
    }
  })
})
