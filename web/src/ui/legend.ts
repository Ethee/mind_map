// ABOUTME: Floating, dismissible legend panel explaining node colours for the active colour mode.
// ABOUTME: Shows grouped file-type swatches in type mode and a depth gradient bar in depth mode.
import { colorLegendGroups, depthGradientStops, type ColorMode } from '../encode'

export class LegendPanel {
  private readonly root: HTMLElement
  private readonly body: HTMLElement
  private closeCallback: (() => void) | null = null

  constructor(container: HTMLElement) {
    this.root = document.createElement('div')
    this.root.className = 'legend-panel'

    const header = document.createElement('div')
    header.className = 'legend-header'

    const title = document.createElement('span')
    title.className = 'legend-title'
    title.textContent = 'Legend'

    const close = document.createElement('button')
    close.type = 'button'
    close.className = 'legend-close'
    close.textContent = '×'
    close.setAttribute('aria-label', 'Hide legend')
    close.addEventListener('click', () => {
      if (this.closeCallback) this.closeCallback()
    })

    header.appendChild(title)
    header.appendChild(close)

    this.body = document.createElement('div')
    this.body.className = 'legend-body'

    this.root.appendChild(header)
    this.root.appendChild(this.body)
    container.appendChild(this.root)
  }

  setContent(colorMode: ColorMode, maxDepth: number): void {
    if (colorMode === 'depth') this.renderDepth(maxDepth)
    else this.renderTypes()
  }

  setVisible(visible: boolean): void {
    this.root.classList.toggle('legend-hidden', !visible)
  }

  onClose(cb: () => void): void {
    this.closeCallback = cb
  }

  private renderTypes(): void {
    this.body.replaceChildren()
    for (const group of colorLegendGroups) {
      const groupEl = document.createElement('div')
      groupEl.className = 'legend-group'

      const titleEl = document.createElement('div')
      titleEl.className = 'legend-group-title'
      titleEl.textContent = group.title
      groupEl.appendChild(titleEl)

      for (const entry of group.entries) {
        const item = document.createElement('div')
        item.className = 'legend-item'

        const swatch = document.createElement('span')
        swatch.className = 'legend-swatch'
        swatch.style.backgroundColor = entry.color

        const label = document.createElement('span')
        label.className = 'legend-label'
        label.textContent = entry.label

        item.appendChild(swatch)
        item.appendChild(label)
        groupEl.appendChild(item)
      }
      this.body.appendChild(groupEl)
    }
  }

  private renderDepth(maxDepth: number): void {
    this.body.replaceChildren()

    const row = document.createElement('div')
    row.className = 'legend-depth'

    const shallow = document.createElement('span')
    shallow.className = 'legend-label'
    shallow.textContent = 'depth 0'

    const bar = document.createElement('span')
    bar.className = 'legend-gradient'
    bar.style.backgroundImage = `linear-gradient(to right, ${depthGradientStops(maxDepth).join(', ')})`

    const deep = document.createElement('span')
    deep.className = 'legend-label'
    deep.textContent = String(maxDepth)

    row.appendChild(shallow)
    row.appendChild(bar)
    row.appendChild(deep)
    this.body.appendChild(row)
  }
}
