// ABOUTME: Docked content viewer panel that renders file content by kind (markdown, text, image, binary).
// ABOUTME: Sanitizes markdown HTML, never injects raw HTML, and exposes loading/content/error/hide states.
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import type { FileContent } from '../types'

function humanReadableSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let size = bytes / 1024
  let unitIndex = 0
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex++
  }
  return `${size.toFixed(1)} ${units[unitIndex]}`
}

export class Panel {
  private root: HTMLElement
  private title: HTMLElement
  private body: HTMLElement
  private closeCallback: (() => void) | null = null

  constructor(container: HTMLElement) {
    this.root = document.createElement('div')
    this.root.className = 'panel panel-hidden'

    const header = document.createElement('div')
    header.className = 'panel-header'

    this.title = document.createElement('span')
    this.title.className = 'panel-title'

    const closeButton = document.createElement('button')
    closeButton.className = 'panel-close'
    closeButton.type = 'button'
    closeButton.textContent = '×'
    closeButton.setAttribute('aria-label', 'Close')
    closeButton.addEventListener('click', () => {
      this.hide()
      if (this.closeCallback) this.closeCallback()
    })

    header.appendChild(this.title)
    header.appendChild(closeButton)

    this.body = document.createElement('div')
    this.body.className = 'panel-body'

    this.root.appendChild(header)
    this.root.appendChild(this.body)
    container.appendChild(this.root)
  }

  private show(): void {
    this.root.classList.remove('panel-hidden')
  }

  private clearBody(): void {
    this.body.replaceChildren()
  }

  showLoading(name: string): void {
    this.title.textContent = name
    this.clearBody()
    const loading = document.createElement('div')
    loading.className = 'panel-loading'
    loading.textContent = 'Loading…'
    this.body.appendChild(loading)
    this.show()
  }

  showContent(content: FileContent, rawSrc: string): void {
    this.title.textContent = content.name
    this.clearBody()

    switch (content.kind) {
      case 'markdown': {
        const markdown = document.createElement('div')
        markdown.className = 'panel-markdown'
        const parsed = marked.parse(content.text ?? '', { async: false }) as string
        markdown.innerHTML = DOMPurify.sanitize(parsed)
        this.body.appendChild(markdown)
        break
      }
      case 'text': {
        const pre = document.createElement('pre')
        pre.className = 'panel-text'
        pre.textContent = content.text ?? ''
        this.body.appendChild(pre)
        break
      }
      case 'image': {
        const image = document.createElement('img')
        image.className = 'panel-image'
        image.src = rawSrc
        image.alt = content.name
        this.body.appendChild(image)
        break
      }
      case 'binary': {
        this.body.appendChild(this.buildBinaryCard(content, rawSrc))
        break
      }
    }

    this.show()
  }

  private buildBinaryCard(content: FileContent, rawSrc: string): HTMLElement {
    const card = document.createElement('div')
    card.className = 'panel-binary'

    const rows: Array<[string, string]> = [
      ['Name', content.name],
      ['Size', humanReadableSize(content.size)],
      ['Extension', content.ext || '(none)'],
      ['MIME', content.mime || '(unknown)'],
    ]

    for (const [label, value] of rows) {
      const row = document.createElement('div')
      row.className = 'panel-binary-row'

      const key = document.createElement('span')
      key.className = 'panel-binary-key'
      key.textContent = label

      const val = document.createElement('span')
      val.className = 'panel-binary-value'
      val.textContent = value

      row.appendChild(key)
      row.appendChild(val)
      card.appendChild(row)
    }

    const note = document.createElement('p')
    note.className = 'panel-binary-note'
    note.textContent = 'This file cannot be previewed.'
    card.appendChild(note)

    // Force a download instead of inline navigation so a content-sniffable file
    // (html, svg, xml) served from the same origin cannot execute as a page.
    const link = document.createElement('a')
    link.className = 'panel-binary-link'
    link.href = rawSrc
    link.download = content.name
    link.rel = 'noopener noreferrer'
    link.textContent = 'Download raw file'
    card.appendChild(link)

    return card
  }

  showError(message: string): void {
    this.clearBody()
    const error = document.createElement('div')
    error.className = 'panel-error'
    error.textContent = message
    this.body.appendChild(error)
    this.show()
  }

  hide(): void {
    this.root.classList.add('panel-hidden')
  }

  onClose(cb: () => void): void {
    this.closeCallback = cb
  }
}
