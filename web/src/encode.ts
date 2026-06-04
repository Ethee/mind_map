// ABOUTME: Visual encoding for the 3D mind map — maps files/folders to colors and sphere sizes.
// ABOUTME: Shared by the layout (per-node color/radius) and the toolbar color legend.
import type { TreeNode } from './types'

const folderColor = '#e0a030'
const defaultFileColor = '#9aa0a6'

// File-extension colors. Languages follow GitHub Linguist's palette so they read the same as on a
// repo page; asset, data, and document types use widely-recognised editor/icon-theme conventions.
const extColors: Record<string, string> = {
  // JavaScript / TypeScript
  js: '#f1e05a', mjs: '#f1e05a', cjs: '#f1e05a', jsx: '#f1e05a',
  ts: '#3178c6', tsx: '#3178c6', mts: '#3178c6', cts: '#3178c6',
  // Systems / compiled
  go: '#00add8',
  rs: '#dea584',
  c: '#555555', h: '#555555',
  cpp: '#f34b7d', cc: '#f34b7d', cxx: '#f34b7d', hpp: '#f34b7d', hh: '#f34b7d', hxx: '#f34b7d',
  cs: '#178600', csx: '#178600',
  java: '#b07219',
  kt: '#a97bff', kts: '#a97bff',
  swift: '#f05138',
  m: '#438eff', mm: '#438eff',
  d: '#ba595e',
  zig: '#ec915c',
  nim: '#ffc200', nims: '#ffc200',
  v: '#4f87c4',
  asm: '#6e4c13', s: '#6e4c13',
  pas: '#e3f171', pp: '#e3f171',
  f: '#4d41b1', f90: '#4d41b1', f95: '#4d41b1', f03: '#4d41b1',
  // Scripting / dynamic
  py: '#3572a5', pyw: '#3572a5', pyi: '#3572a5',
  rb: '#701516', erb: '#701516', gemspec: '#701516', rake: '#701516',
  php: '#4f5d95', phtml: '#4f5d95',
  pl: '#0298c3', pm: '#0298c3',
  lua: '#4f5bd5',
  r: '#198ce7',
  dart: '#00b4ab',
  jl: '#a270ba',
  groovy: '#4298b8', gradle: '#4298b8',
  ps1: '#012456', psm1: '#012456', psd1: '#012456',
  vb: '#945db7',
  hx: '#df7900',
  // Functional
  ex: '#6e4a7e', exs: '#6e4a7e',
  erl: '#b83998', hrl: '#b83998',
  hs: '#5e5086', lhs: '#5e5086',
  clj: '#db5855', cljs: '#db5855', cljc: '#db5855', edn: '#db5855',
  ml: '#3be133', mli: '#3be133',
  fs: '#b845fc', fsx: '#b845fc', fsi: '#b845fc',
  scala: '#c22d40', sc: '#c22d40',
  lisp: '#3fb68b', lsp: '#3fb68b', cl: '#3fb68b',
  scm: '#1e4aec', ss: '#1e4aec',
  rkt: '#3c5caa',
  elm: '#60b5cc',
  nix: '#7e7eff',
  // Shells
  sh: '#89e051', bash: '#89e051', zsh: '#89e051', fish: '#89e051', ksh: '#89e051',
  bat: '#c1f12e', cmd: '#c1f12e',
  // Web / markup / frameworks
  html: '#e34c26', htm: '#e34c26', xhtml: '#e34c26',
  css: '#563d7c',
  scss: '#c6538c', sass: '#a53b70',
  less: '#1d365d', styl: '#ff6347',
  vue: '#41b883', svelte: '#ff3e00', astro: '#ff5a03',
  coffee: '#244776', res: '#ed5051',
  xml: '#0060ac', xsl: '#0060ac', xslt: '#0060ac',
  svg: '#ff9900',
  // Docs
  md: '#083fa1', markdown: '#083fa1', mdown: '#083fa1', mkd: '#083fa1', mdx: '#083fa1',
  tex: '#3d6117', latex: '#3d6117', sty: '#3d6117', cls: '#3d6117', bib: '#3d6117',
  adoc: '#73a0c5', asciidoc: '#73a0c5',
  org: '#77aa99',
  // Data / config
  json: '#f0a732', json5: '#f0a732', jsonc: '#f0a732',
  yaml: '#cb171e', yml: '#cb171e',
  toml: '#9c4221',
  ini: '#6d8086', cfg: '#6d8086', conf: '#6d8086', properties: '#6d8086',
  env: '#ecd53f',
  csv: '#237346', tsv: '#237346',
  sql: '#e38c00',
  graphql: '#e10098', gql: '#e10098',
  proto: '#c8a45c',
  sol: '#aa6746',
  hcl: '#844fba', tf: '#844fba', tfvars: '#844fba',
  ipynb: '#da5b0b',
  lock: '#8b949e',
  // Build / VCS
  mk: '#427819', cmake: '#da3434',
  gitignore: '#f14e32', gitattributes: '#f14e32', gitmodules: '#f14e32',
  editorconfig: '#6d8086',
  // Images
  png: '#d56fa0', jpg: '#d56fa0', jpeg: '#d56fa0', gif: '#d56fa0',
  webp: '#d56fa0', bmp: '#d56fa0', ico: '#d56fa0', avif: '#d56fa0',
  tiff: '#d56fa0', tif: '#d56fa0', heic: '#d56fa0',
  // Fonts
  ttf: '#ab47bc', otf: '#ab47bc', woff: '#ab47bc', woff2: '#ab47bc', eot: '#ab47bc',
  // Archives
  zip: '#a0826d', tar: '#a0826d', gz: '#a0826d', tgz: '#a0826d',
  bz2: '#a0826d', xz: '#a0826d', '7z': '#a0826d', rar: '#a0826d', zst: '#a0826d',
  // Audio / video
  mp3: '#26a69a', wav: '#26a69a', flac: '#26a69a', ogg: '#26a69a', m4a: '#26a69a', aac: '#26a69a',
  mp4: '#ef5350', mov: '#ef5350', avi: '#ef5350', mkv: '#ef5350', webm: '#ef5350', flv: '#ef5350', wmv: '#ef5350',
  // Documents
  pdf: '#e53935',
  doc: '#2b579a', docx: '#2b579a', rtf: '#6d8086',
  xls: '#217346', xlsx: '#217346',
  ppt: '#d24726', pptx: '#d24726',
  // Binaries / output
  exe: '#6b7280', dll: '#6b7280', so: '#6b7280', dylib: '#6b7280',
  bin: '#6b7280', o: '#6b7280', a: '#6b7280', class: '#6b7280', wasm: '#6b7280',
  log: '#6d8086',
}

// Well-known files that carry no extension; matched on the lowercased filename.
const nameColors: Record<string, string> = {
  dockerfile: '#384d54',
  makefile: '#427819',
  rakefile: '#701516',
  gemfile: '#701516',
  procfile: '#6d8086',
  vagrantfile: '#1563ff',
  brewfile: '#701516',
}

export function nodeColor(node: TreeNode): string {
  if (node.type === 'dir') return folderColor
  const named = nameColors[node.name.toLowerCase()]
  if (named) return named
  return extColors[node.ext] ?? defaultFileColor
}

export function nodeRadius(node: TreeNode, depth: number): number {
  if (node.type === 'dir') {
    return depth === 0 ? 3.8 : 1.4
  }
  const r = 0.5 + 0.5 * Math.log2(node.size + 2)
  return Math.min(2.0, Math.max(0.5, r))
}

export type ColorMode = 'type' | 'depth'

// Depth gradient: shallow nodes start blue and deepen toward red, so distance from the root reads
// at a glance. Returned as an hsl() string, which both THREE.Color and CSS backgrounds accept.
const depthHueShallow = 240
const depthHueDeep = 0

export function depthColor(depth: number, maxDepth: number): string {
  const t = maxDepth > 0 ? Math.min(1, depth / maxDepth) : 0
  const hue = Math.round(depthHueShallow + (depthHueDeep - depthHueShallow) * t)
  return `hsl(${hue}, 70%, 55%)`
}

export function depthGradientStops(maxDepth: number, samples = 6): string[] {
  const steps = Math.max(1, samples)
  const stops: string[] = []
  for (let i = 0; i <= steps; i++) {
    stops.push(depthColor((i / steps) * maxDepth, maxDepth))
  }
  return stops
}

export interface LegendEntry {
  label: string
  color: string
}

export interface LegendGroup {
  title: string
  entries: LegendEntry[]
}

// A representative grouped sample — the full palette has far more extensions than are worth listing.
export const colorLegendGroups: LegendGroup[] = [
  {
    title: 'Languages',
    entries: [
      { label: 'JavaScript', color: extColors.js },
      { label: 'TypeScript', color: extColors.ts },
      { label: 'Python', color: extColors.py },
      { label: 'Go', color: extColors.go },
      { label: 'Rust', color: extColors.rs },
      { label: 'C / C++', color: extColors.cpp },
      { label: 'C#', color: extColors.cs },
      { label: 'Java', color: extColors.java },
      { label: 'Ruby', color: extColors.rb },
      { label: 'Shell', color: extColors.sh },
    ],
  },
  {
    title: 'Web & docs',
    entries: [
      { label: 'HTML', color: extColors.html },
      { label: 'CSS', color: extColors.css },
      { label: 'Vue / Svelte', color: extColors.vue },
      { label: 'Markdown', color: extColors.md },
    ],
  },
  {
    title: 'Data & config',
    entries: [
      { label: 'JSON', color: extColors.json },
      { label: 'YAML', color: extColors.yaml },
      { label: 'SQL', color: extColors.sql },
      { label: 'CSV', color: extColors.csv },
    ],
  },
  {
    title: 'Documents',
    entries: [
      { label: 'PDF', color: extColors.pdf },
      { label: 'Word', color: extColors.doc },
      { label: 'Excel', color: extColors.xls },
    ],
  },
  {
    title: 'Assets',
    entries: [
      { label: 'Image', color: extColors.png },
      { label: 'Font', color: extColors.ttf },
      { label: 'Archive', color: extColors.zip },
      { label: 'Audio', color: extColors.mp3 },
      { label: 'Video', color: extColors.mp4 },
    ],
  },
  {
    title: 'Structure',
    entries: [
      { label: 'Folder', color: folderColor },
      { label: 'Binary', color: extColors.bin },
      { label: 'Other', color: defaultFileColor },
    ],
  },
]
