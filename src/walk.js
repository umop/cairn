import { statSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

export function collectFiles(paths, minSize = 0) {
  const out = []
  const visit = (p) => {
    let st
    try {
      st = statSync(p)
    } catch {
      return
    }
    if (st.isFile()) {
      if (st.size >= minSize) out.push({ path: p, size: st.size })
    } else if (st.isDirectory()) {
      let entries
      try {
        entries = readdirSync(p)
      } catch {
        return
      }
      for (const entry of entries) visit(join(p, entry))
    }
  }
  for (const p of paths) visit(p)
  return out
}
