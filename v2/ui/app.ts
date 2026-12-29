import { readLibrary, searchQuotes, saveQuote, type Quote } from './library.ts'

type Controls = {
  review: HTMLElementTagNameMap['button']
  add: HTMLElementTagNameMap['button']
  all: HTMLElementTagNameMap['button']
  favorites: HTMLElementTagNameMap['button']
  topic: HTMLElementTagNameMap['select']
  search: HTMLElementTagNameMap['input']
  'storage-error': HTMLElementTagNameMap['p']
  count: HTMLElementTagNameMap['p']
  cards: HTMLElementTagNameMap['section']
  empty: HTMLElementTagNameMap['section']
  'empty-title': HTMLElementTagNameMap['h2']
  'empty-action': HTMLElementTagNameMap['button']
  reader: HTMLElementTagNameMap['dialog']
  'reader-title': HTMLElementTagNameMap['h2']
  'close-reader': HTMLElementTagNameMap['button']
  'reader-body': HTMLElementTagNameMap['section']
  'reader-topic': HTMLElementTagNameMap['p']
  'reader-text': HTMLElementTagNameMap['blockquote']
  'reader-context': HTMLElementTagNameMap['section']
  'reader-note': HTMLElementTagNameMap['p']
  'reader-error': HTMLElementTagNameMap['p']
  'reader-star': HTMLElementTagNameMap['button']
  edit: HTMLElementTagNameMap['button']
  previous: HTMLElementTagNameMap['button']
  position: HTMLElementTagNameMap['span']
  next: HTMLElementTagNameMap['button']
  editor: HTMLElementTagNameMap['dialog']
  'editor-title': HTMLElementTagNameMap['h2']
  text: HTMLElementTagNameMap['textarea']
  'edit-topic': HTMLElementTagNameMap['input']
  topics: HTMLElementTagNameMap['datalist']
  note: HTMLElementTagNameMap['textarea']
  'edit-error': HTMLElementTagNameMap['p']
  delete: HTMLElementTagNameMap['button']
  confirmation: HTMLElementTagNameMap['span']
  'cancel-edit': HTMLElementTagNameMap['button']
  save: HTMLElementTagNameMap['button']
  card: HTMLElementTagNameMap['template']
}
function el<K extends keyof Controls>(id: K): Controls[K] {
  const node = document.getElementById(id)
  if (!node) throw Error('Missing element: ' + id)
  return node as Controls[K]
}
const key = 'hd.dev-quotes.library.v1'
const reader = el('reader')
const editor = el('editor')
let library: Quote[] = []
let results: Quote[] = []
let activeId = ''
let editId: string | undefined
let favoritesOnly = false
let returnFocus: (() => void) | undefined
let storageReady = false

function showMessage(id: keyof Controls, text = '') {
  const element = el(id)
  element.textContent = text
  element.hidden = !text
}

function read() {
  return readLibrary(localStorage.getItem(key))
}

function load() {
  try {
    library = read()
    storageReady = true
    showMessage('storage-error')
  } catch {
    storageReady = false
    showMessage('storage-error', '无法读取本地金句库。请重新打开插件后重试。')
  }
  render()
}

function commit(update: (items: Quote[]) => Quote[], errorId: keyof Controls = 'storage-error') {
  try {
    const next = update(read())
    localStorage.setItem(key, JSON.stringify(next))
    library = next
    showMessage(errorId)
    render()
    return true
  } catch (error) {
    const hint =
      error instanceof DOMException
        ? '本机存储不可用或空间不足。'
        : error instanceof Error
          ? error.message
          : String(error)
    showMessage(errorId, `无法保存。${hint}`)
    return false
  }
}

function markStar(button: HTMLElement, item: Quote, symbol = false) {
  button.setAttribute('aria-pressed', String(item.favorite))
  button.setAttribute('aria-label', item.favorite ? '取消收藏' : '收藏')
  if (symbol) button.firstElementChild!.textContent = item.favorite ? '★' : '☆'
  else button.textContent = item.favorite ? '已收藏' : '收藏'
}

function toggleFavorite(id: string) {
  const errorId = reader.open ? 'reader-error' : 'storage-error'
  if (
    commit(
      (items) => items.map((item) => (item.id === id ? { ...item, favorite: !item.favorite } : item)),
      errorId,
    )
  ) {
    if (!reader.open) {
      const card = Array.from(el('cards').querySelectorAll<HTMLElement>('[data-id]')).find(
        (item) => item.dataset.id === id,
      )
      ;(card?.querySelector<HTMLElement>('.star') ?? el('favorites')).focus()
    }
  }
}

function render() {
  const topics = [...new Set(library.map((item) => item.topic).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'zh-CN'),
  )
  const select = el('topic')
  const selection = select.value
  select.replaceChildren(new Option('全部主题', ''), ...topics.map((topic) => new Option(topic, topic)))
  select.value = topics.includes(selection) ? selection : ''
  el('topics').replaceChildren(...topics.map((topic) => new Option(topic, topic)))
  el('all').setAttribute('aria-pressed', String(!favoritesOnly))
  el('favorites').setAttribute('aria-pressed', String(favoritesOnly))
  const query = el('search').value
  results = searchQuotes(library, query, select.value, favoritesOnly)
  el('count').textContent = storageReady ? `${results.length} 条金句` : ''
  el('review').disabled = !results.length
  el('add').disabled = !storageReady
  el('cards').replaceChildren(
    ...results.map((item) => {
      const card = el('card').content.firstElementChild!.cloneNode(true) as HTMLElement
      card.dataset.id = item.id
      card.querySelector<HTMLElement>('.topic')!.textContent = item.topic || '未分类'
      card.querySelector<HTMLElement>('blockquote p')!.textContent = item.text
      const star = card.querySelector<HTMLElement>('.star')!
      markStar(star, item, true)
      star.addEventListener('click', () => toggleFavorite(item.id))
      card.querySelector<HTMLElement>('.read')!.addEventListener('click', () => openReader(item.id))
      return card
    }),
  )
  const filtered = favoritesOnly || Boolean(query.trim() || select.value)
  el('empty').hidden = !storageReady || !!results.length
  el('empty-title').textContent = filtered ? '没有匹配的金句' : '还没有金句'
  el('empty-action').textContent = filtered ? '清空筛选' : '新增金句'
  el('empty-action').onclick = filtered ? resetFilters : () => openEditor()
  if (reader.open) {
    if (library.some((item) => item.id === activeId)) renderReader()
    else reader.close()
  }
}

function resetFilters() {
  favoritesOnly = false
  el('search').value = ''
  el('topic').value = ''
  render()
  el('search').focus()
}

function openReader(id: string) {
  activeId = id
  const trigger = document.activeElement
  returnFocus = trigger?.classList.contains('read')
    ? () => {
        const card = Array.from(el('cards').querySelectorAll<HTMLElement>('[data-id]')).find(
          (item) => item.dataset.id === id,
        )
        ;(card?.querySelector<HTMLElement>('.read') ?? el('favorites')).focus()
      }
    : () => el('review').focus()
  showMessage('reader-error')
  renderReader()
  reader.showModal()
  el('close-reader').focus({ preventScroll: true })
}

function renderReader() {
  const item = library.find((quote) => quote.id === activeId)
  if (!item) {
    reader.close()
    return
  }
  const index = results.findIndex((quote) => quote.id === activeId)
  el('reader-topic').textContent = item.topic || '未分类'
  el('reader-text').textContent = item.text
  el('reader-context').hidden = !item.note
  el('reader-note').textContent = item.note
  markStar(el('reader-star'), item)
  el('position').textContent = index < 0 ? '' : `${index + 1} / ${results.length}`
  el('previous').disabled = index <= 0
  el('next').disabled = index < 0 || index >= results.length - 1
}

function move(offset: number) {
  const index = results.findIndex((item) => item.id === activeId)
  const next = results[index + offset]
  if (index < 0 || !next) return
  activeId = next.id
  renderReader()
  if (document.activeElement === document.body) el('close-reader').focus()
}

function openEditor(item?: Quote) {
  const trigger = document.activeElement
  editId = item?.id
  el('editor-title').textContent = item ? '编辑金句' : '新增金句'
  el('text').value = item?.text ?? ''
  el('edit-topic').value = item?.topic ?? ''
  el('note').value = item?.note ?? ''
  el('delete').hidden = !item
  el('delete').textContent = '删除金句'
  el('confirmation').hidden = true
  showMessage('edit-error')
  editor.showModal()
  el('text').focus({ preventScroll: true })
  editor.addEventListener(
    'close',
    () => {
      if (reader.open) el('edit').focus()
      else if (trigger instanceof HTMLElement && trigger.isConnected && !trigger.hidden) trigger.focus()
    },
    { once: true },
  )
}

el('search').addEventListener('input', render)
el('topic').addEventListener('change', render)
el('all').onclick = () => {
  favoritesOnly = false
  render()
}
el('favorites').onclick = () => {
  favoritesOnly = true
  render()
}
el('add').onclick = () => openEditor()
el('review').onclick = () => openReader(results[0].id)
el('close-reader').onclick = () => reader.close()
el('previous').onclick = () => move(-1)
el('next').onclick = () => move(1)
el('reader-star').onclick = () => toggleFavorite(activeId)
el('edit').onclick = () => openEditor(library.find((item) => item.id === activeId))
reader.addEventListener('close', () => returnFocus?.())
reader.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  move(event.key === 'ArrowLeft' ? -1 : 1)
})
el('cancel-edit').onclick = () => editor.close()
el('save').onclick = () => {
  const draft = { id: editId, text: el('text').value, topic: el('edit-topic').value, note: el('note').value }
  if (commit((items) => saveQuote(items, draft), 'edit-error')) {
    editor.close()
    if (!editId && (favoritesOnly || el('search').value || el('topic').value)) resetFilters()
  } else if (!draft.text.trim()) el('text').focus()
}
el('delete').onclick = () => {
  if (el('confirmation').hidden) {
    el('confirmation').hidden = false
    el('delete').textContent = '确认删除'
    el('cancel-edit').focus()
    return
  }
  if (commit((items) => items.filter((item) => item.id !== editId), 'edit-error')) editor.close()
}
window.desk?.on('visibility', (visible) => {
  if (visible) load()
})
window.addEventListener('storage', (event) => {
  if (event.key === key || event.key === null) load()
})
load()
