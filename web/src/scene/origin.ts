// ABOUTME: Builds the origin frame-of-reference gizmo: three colored axis lines through the center.
// ABOUTME: Axis length scales to the layout extent so the center stays an obvious anchor at any zoom.
import * as THREE from 'three'
import type { LayoutResult } from '../layout'

const axisColors = { x: 0xd2604a, y: 0x5cb85c, z: 0x4a90d2 }
const axisOpacity = 0.4
const minAxisLength = 10

function farthestNodeRadius(layout: LayoutResult): number {
  let maxRadius = 0
  for (const node of layout.nodes) {
    const { x, y, z } = node.position
    const radius = Math.sqrt(x * x + y * y + z * z)
    if (radius > maxRadius) maxRadius = radius
  }
  return maxRadius
}

function buildAxis(direction: THREE.Vector3, length: number, color: number): THREE.LineSegments {
  const positions = new Float32Array([
    -direction.x * length, -direction.y * length, -direction.z * length,
    direction.x * length, direction.y * length, direction.z * length,
  ])
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity: axisOpacity })
  return new THREE.LineSegments(geometry, material)
}

export function buildOrigin(layout: LayoutResult): THREE.Group {
  const length = Math.max(farthestNodeRadius(layout) * 1.1, minAxisLength)

  const group = new THREE.Group()
  group.add(buildAxis(new THREE.Vector3(1, 0, 0), length, axisColors.x))
  group.add(buildAxis(new THREE.Vector3(0, 1, 0), length, axisColors.y))
  group.add(buildAxis(new THREE.Vector3(0, 0, 1), length, axisColors.z))
  return group
}
