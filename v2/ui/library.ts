export type Quote = { id: string; text: string; topic: string; note: string; favorite: boolean }
export type Draft = Omit<Quote, 'id' | 'favorite'> & { id?: string }
const examples = [
  {
    id: 'example-1',
    text: '你跳脱出这些具体的事物，而去找它们的共性了。',
    topic: '抽象思维',
    note: '把几个具体案例并排，找出它们共有的约束和变化点，再决定是否提炼成一条规则。',
    favorite: false,
  },
  {
    id: 'example-2',
    text: '现在代码屎不屎山已经不重要了',
    topic: '工程取舍',
    note: '先看现有代码是否拖慢交付、增加故障或阻碍下一次修改，再决定哪一块值得重构。',
    favorite: false,
  },
  {
    id: 'example-3',
    text: '和客户对齐需求时必须明确具体交付项，避免模糊表述',
    topic: '需求沟通',
    note: '写清交付物、范围和验收标准。例如约定报表包含哪些字段，以及怎样确认数据正确。',
    favorite: false,
  },
]

export function readLibrary(raw: string | null): Quote[] {
  if (raw === null) return examples.map((item) => ({ ...item }))
  const items = JSON.parse(raw)
  const ids = new Set()
  if (
    !Array.isArray(items) ||
    items.some((item) => {
      if (
        !item ||
        typeof item.id !== 'string' ||
        !item.id ||
        ids.has(item.id) ||
        typeof item.text !== 'string' ||
        !item.text.trim() ||
        typeof item.topic !== 'string' ||
        typeof item.note !== 'string' ||
        typeof item.favorite !== 'boolean'
      )
        return true
      ids.add(item.id)
      return false
    })
  )
    throw Error('本地金句库的格式无效')
  return items
}

export function searchQuotes(items: Quote[], query: string, topic: string, favorites: boolean) {
  const terms = query.toLowerCase().trim().split(/\s+/u).filter(Boolean)
  return items.filter((item) => {
    if ((topic && item.topic !== topic) || (favorites && !item.favorite)) return false
    const content = [item.text, item.topic, item.note].join(' ').toLowerCase()
    return terms.every((term) => content.includes(term))
  })
}

export function saveQuote(items: Quote[], draft: Draft): Quote[] {
  const text = draft.text.trim()
  const topic = draft.topic.trim()
  const note = draft.note.trim()
  if (!text) throw Error('请输入金句正文。')
  if (text.length > 500 || topic.length > 24 || note.length > 2000) throw Error('超出字数限制，请缩短后再保存。')
  const previous = items.find((item) => item.id === draft.id)
  if (draft.id && !previous) throw Error('这条金句已被删除。')
  const quote = {
    id: previous?.id ?? crypto.randomUUID(),
    text,
    topic,
    note,
    favorite: previous?.favorite ?? false,
  }
  return previous ? items.map((item) => (item.id === quote.id ? quote : item)) : [quote, ...items]
}
