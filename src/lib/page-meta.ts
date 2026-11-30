import type { PageMeta } from '@/core/seo'

function upsertMeta(
  doc: Document,
  key: 'name' | 'property',
  value: string,
  content: string,
): void {
  const selector = `meta[${key}="${value}"]`
  const existing = doc.head.querySelector<HTMLMetaElement>(selector)
  const element = existing ?? doc.createElement('meta')

  if (existing === null) {
    element.setAttribute(key, value)
    doc.head.append(element)
  }

  element.setAttribute('content', content)
}

function upsertCanonical(doc: Document, href: string): void {
  const existing = doc.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]',
  )
  const element = existing ?? doc.createElement('link')

  if (existing === null) {
    element.setAttribute('rel', 'canonical')
    doc.head.append(element)
  }

  element.setAttribute('href', href)
}

/** Writes route metadata into an existing document, updating the tags shipped in index.html. */
export function applyPageMeta(meta: PageMeta, doc: Document = document): void {
  doc.title = meta.title

  upsertMeta(doc, 'name', 'description', meta.description)
  upsertMeta(
    doc,
    'name',
    'robots',
    meta.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large',
  )

  upsertMeta(doc, 'property', 'og:title', meta.title)
  upsertMeta(doc, 'property', 'og:description', meta.description)
  upsertMeta(doc, 'property', 'og:url', meta.canonical)

  upsertMeta(doc, 'name', 'twitter:title', meta.title)
  upsertMeta(doc, 'name', 'twitter:description', meta.description)
  upsertMeta(doc, 'name', 'twitter:url', meta.canonical)

  upsertCanonical(doc, meta.canonical)
}
