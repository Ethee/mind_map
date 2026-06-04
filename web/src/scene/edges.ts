// ABOUTME: Builds dim line segments connecting parent and child nodes from the layout edges.
// ABOUTME: One LineSegments object with two vertices per edge in a single BufferGeometry.
import * as THREE from 'three'
import type { LayoutResult } from '../layout'

const edgeColor = 0x39414f

export function buildEdges(layout: LayoutResult): THREE.LineSegments {
  const positions = new Float32Array(layout.edges.length * 6)

  for (let i = 0; i < layout.edges.length; i++) {
    const [from, to] = layout.edges[i]
    const offset = i * 6
    positions[offset] = from.x
    positions[offset + 1] = from.y
    positions[offset + 2] = from.z
    positions[offset + 3] = to.x
    positions[offset + 4] = to.y
    positions[offset + 5] = to.z
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))

  const material = new THREE.LineBasicMaterial({
    color: edgeColor,
    transparent: true,
    opacity: 0.3,
  })

  return new THREE.LineSegments(geometry, material)
}
