export async function findProviders(
  cid,
  { cap = 20, timeoutMs = 30000, endpoint = 'https://delegated-ipfs.dev' } = {},
) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const url = `${endpoint.replace(/\/$/, '')}/routing/v1/providers/${cid}`
    const resp = await fetch(url, {
      headers: { Accept: 'application/x-ndjson' },
      signal: controller.signal,
    })
    if (resp.status === 404) return []
    if (!resp.ok) throw new Error(`routing v1 returned HTTP ${resp.status}`)

    const byId = new Map()
    const decoder = new TextDecoder()
    let buffer = ''

    for await (const chunk of resp.body) {
      buffer += decoder.decode(chunk, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed) continue
        try {
          const obj = JSON.parse(trimmed)
          const id = obj.ID ?? obj.Provider?.ID ?? null
          if (!id) continue
          const incomingProtocols = obj.Protocols ?? (obj.Schema ? [obj.Schema] : [])
          const incomingAddrs = obj.Addrs ?? obj.Provider?.Addrs ?? []
          const existing = byId.get(id)
          if (existing) {
            for (const p of incomingProtocols)
              if (!existing.protocols.includes(p)) existing.protocols.push(p)
            for (const a of incomingAddrs)
              if (!existing.addrs.includes(a)) existing.addrs.push(a)
          } else {
            byId.set(id, {
              id,
              protocols: [...incomingProtocols],
              addrs: [...incomingAddrs],
            })
          }
        } catch {
          // skip non-JSON lines
        }
      }
      if (byId.size >= cap) break
    }
    return Array.from(byId.values()).slice(0, cap)
  } catch (e) {
    if (e.name === 'AbortError') return []
    throw e
  } finally {
    clearTimeout(timer)
  }
}
