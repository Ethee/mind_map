// ABOUTME: A small DOM tooltip that follows the cursor and shows the hovered node's filename.
// ABOUTME: Positioned within the scene container; pointer-events none so it never blocks picking.
const cursorOffset = 14

export class Tooltip {
  private readonly container: HTMLElement
  private readonly el: HTMLElement

  constructor(container: HTMLElement) {
    this.container = container
    this.el = document.createElement('div')
    this.el.className = 'node-tooltip node-tooltip-hidden'
    container.appendChild(this.el)
  }

  show(text: string, clientX: number, clientY: number): void {
    this.el.textContent = text
    this.el.classList.remove('node-tooltip-hidden')

    // Offset from the cursor, then flip back across it near the right/bottom edges so
    // the label stays fully inside the scene rather than spilling off-screen.
    const bounds = this.container.getBoundingClientRect()
    const width = this.el.offsetWidth
    const height = this.el.offsetHeight

    let left = clientX - bounds.left + cursorOffset
    let top = clientY - bounds.top + cursorOffset
    if (left + width > bounds.width) left = clientX - bounds.left - cursorOffset - width
    if (top + height > bounds.height) top = clientY - bounds.top - cursorOffset - height

    this.el.style.left = `${left}px`
    this.el.style.top = `${top}px`
  }

  hide(): void {
    this.el.classList.add('node-tooltip-hidden')
  }
}
