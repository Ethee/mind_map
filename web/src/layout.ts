// ABOUTME: Pure tree layout — places nodes either on concentric shells around the origin ('radial')
// ABOUTME: or clustered around their own parent ('moons'). No three.js/DOM; runs under node/vitest.
import type { TreeNode } from './types'
import { nodeColor, nodeRadius } from './encode'

export interface Vec3 {
  x: number
  y: number
  z: number
}

export interface LayoutNode {
  node: TreeNode
  position: Vec3
  depth: number
  parent: LayoutNode | null
  radius: number
  color: string
}

export interface LayoutResult {
  nodes: LayoutNode[]
  byPath: Map<string, LayoutNode>
  edges: Array<[Vec3, Vec3]>
  maxDepth: number
}

// 'radial' spreads children on concentric shells around the origin (planet layers);
// 'moons' clusters children locally around their own parent.
export type LayoutMode = 'radial' | 'moons'

const goldenAngle = Math.PI * (3 - Math.sqrt(5))

function length(v: Vec3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z)
}

function normalize(v: Vec3, fallback: Vec3): Vec3 {
  const len = length(v)
  if (len < 1e-9) return { ...fallback }
  return { x: v.x / len, y: v.y / len, z: v.z / len }
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  }
}

// Build an orthonormal basis (right, up, forward). The chosen reference up is
// swapped when it is nearly parallel to forward to avoid a degenerate cross product.
function orthonormalBasis(forward: Vec3): { right: Vec3; up: Vec3; forward: Vec3 } {
  const reference: Vec3 =
    Math.abs(forward.y) > 0.99 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 }
  const right = normalize(cross(reference, forward), { x: 1, y: 0, z: 0 })
  const up = normalize(cross(forward, right), { x: 0, y: 1, z: 0 })
  return { right, up, forward }
}

// Direction in world space from a local-frame point where +Z is forward.
function localToWorld(
  basis: { right: Vec3; up: Vec3; forward: Vec3 },
  local: Vec3,
): Vec3 {
  return {
    x: basis.right.x * local.x + basis.up.x * local.y + basis.forward.x * local.z,
    y: basis.right.y * local.x + basis.up.y * local.y + basis.forward.y * local.z,
    z: basis.right.z * local.x + basis.up.z * local.y + basis.forward.z * local.z,
  }
}

// Fibonacci sphere: k evenly spread unit directions over the full sphere.
function fullSphereDirections(k: number): Vec3[] {
  const directions: Vec3[] = []
  for (let j = 0; j < k; j++) {
    const z = 1 - (2 * (j + 0.5)) / k
    const r = Math.sqrt(Math.max(0, 1 - z * z))
    const azimuth = j * goldenAngle
    directions.push({ x: r * Math.cos(azimuth), y: r * Math.sin(azimuth), z })
  }
  return directions
}

// Golden-angle (sunflower) spiral mapped onto a spherical cap of half-angle beta
// around the given axis, returned as world-space unit directions. A single child
// is placed exactly on the axis so one-child chains stay aligned with the axis.
function capDirections(axis: Vec3, beta: number, k: number): Vec3[] {
  if (k <= 0) return []
  if (k === 1) return [normalize(axis, axis)]

  const basis = orthonormalBasis(axis)
  const cosBeta = Math.cos(beta)
  const directions: Vec3[] = []
  for (let j = 0; j < k; j++) {
    const t = (j + 0.5) / k
    const polar = Math.acos(1 - t * (1 - cosBeta))
    const azimuth = j * goldenAngle
    const sinPolar = Math.sin(polar)
    const local: Vec3 = {
      x: sinPolar * Math.cos(azimuth),
      y: sinPolar * Math.sin(azimuth),
      z: Math.cos(polar),
    }
    directions.push(normalize(localToWorld(basis, local), axis))
  }
  return directions
}

// Cap half-angle for a node's children. It is capped below acos(parentRadius/nearestChildRadius)
// — the angle past which the closest-in child would sit nearer the origin than its parent — so
// every branch fans strictly OUTWARD and never folds inward. The cap widens with child count (so
// big directories spread more) up to that ceiling. Taking the nearest child radius keeps the
// ceiling honest when folder and leaf steps differ.
function capBeta(parentRadius: number, nearestChildRadius: number, k: number): number {
  const outwardCeiling = Math.acos(parentRadius / nearestChildRadius) * 0.9
  const widthForCount = 0.3 + 0.2 * Math.log2(k + 1)
  return Math.max(0.25, Math.min(outwardCeiling, widthForCount))
}

// Cap half-angle for 'moons' mode: a wide outward halo so children wrap around the
// parent's outer hemisphere as a local cluster. Held just under pi/2 so a moon — placed
// one step off the parent at this angle — still never lands nearer the origin than its parent.
function moonBeta(k: number): number {
  const widthForCount = 0.6 + 0.3 * Math.log2(k + 1)
  return Math.min((Math.PI / 2) * 0.95, widthForCount)
}

// Radial step from a parent shell to a child, chosen by kind so the folder hierarchy
// and the file leaves can be spaced independently.
function childStep(child: TreeNode, folderSpacing: number, leafSpacing: number): number {
  return child.type === 'dir' ? folderSpacing : leafSpacing
}

export function computeLayout(
  root: TreeNode,
  folderSpacing = 14,
  leafSpacing = folderSpacing,
  mode: LayoutMode = 'radial',
): LayoutResult {
  const nodes: LayoutNode[] = []
  const byPath = new Map<string, LayoutNode>()
  const edges: Array<[Vec3, Vec3]> = []

  // Place a node's children one folder- or leaf-step away. In 'radial' mode each child sits
  // on the next shell out from the origin (concentric "planet layers"); in 'moons' mode each
  // child orbits its own parent at that fixed local distance, clustering as "moons". The root
  // fans its children over the full sphere either way. Recurse so subtrees open outward.
  function placeChildren(parent: LayoutNode): void {
    const children = parent.node.children
    if (!children || children.length === 0) return

    const k = children.length
    const childDepth = parent.depth + 1
    // The parent is always a directory, so its distance from the origin is the running
    // sum of the folder steps along its path; each child sits one step beyond it.
    const parentRadius = length(parent.position)

    let directions: Vec3[]
    if (parent.depth === 0) {
      directions = fullSphereDirections(k)
    } else {
      const axis = normalize(parent.position, { x: 0, y: 1, z: 0 })
      if (mode === 'moons') {
        directions = capDirections(axis, moonBeta(k), k)
      } else {
        let nearestStep = folderSpacing
        for (const child of children) {
          nearestStep = Math.min(nearestStep, childStep(child, folderSpacing, leafSpacing))
        }
        directions = capDirections(axis, capBeta(parentRadius, parentRadius + nearestStep, k), k)
      }
    }

    for (let j = 0; j < k; j++) {
      const childNode = children[j]
      const direction = directions[j]
      const step = childStep(childNode, folderSpacing, leafSpacing)
      const position: Vec3 =
        mode === 'moons'
          ? {
              x: parent.position.x + direction.x * step,
              y: parent.position.y + direction.y * step,
              z: parent.position.z + direction.z * step,
            }
          : {
              x: direction.x * (parentRadius + step),
              y: direction.y * (parentRadius + step),
              z: direction.z * (parentRadius + step),
            }
      const childLayout: LayoutNode = {
        node: childNode,
        position,
        depth: childDepth,
        parent,
        radius: nodeRadius(childNode, childDepth),
        color: nodeColor(childNode),
      }
      nodes.push(childLayout)
      byPath.set(childNode.path, childLayout)
      edges.push([parent.position, position])
      placeChildren(childLayout)
    }
  }

  const rootLayout: LayoutNode = {
    node: root,
    position: { x: 0, y: 0, z: 0 },
    depth: 0,
    parent: null,
    radius: nodeRadius(root, 0),
    color: nodeColor(root),
  }
  nodes.push(rootLayout)
  byPath.set(root.path, rootLayout)
  placeChildren(rootLayout)

  let maxDepth = 0
  for (const node of nodes) {
    if (node.depth > maxDepth) maxDepth = node.depth
  }

  return { nodes, byPath, edges, maxDepth }
}
