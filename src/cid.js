import { createReadStream } from 'node:fs'
import { importer } from 'ipfs-unixfs-importer'
import { MemoryBlockstore } from 'blockstore-core'

const IMPORT_OPTS = { cidVersion: 1, rawLeaves: true }

export async function computeCidForFile(filePath) {
  const blockstore = new MemoryBlockstore()
  const source = [{ path: filePath, content: createReadStream(filePath) }]
  let last
  for await (const entry of importer(source, blockstore, IMPORT_OPTS)) {
    last = entry
  }
  if (!last) throw new Error('importer produced no entries')
  return last.cid.toString()
}

export async function computeCidForBytes(bytes) {
  const blockstore = new MemoryBlockstore()
  const source = [{ content: bytes }]
  let last
  for await (const entry of importer(source, blockstore, IMPORT_OPTS)) {
    last = entry
  }
  return last.cid.toString()
}
