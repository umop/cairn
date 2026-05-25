const FILECOIN_PROTOCOLS = new Set([
  'transport-graphsync-filecoinv1',
  'transport-graphsync-filecoinv2',
])

export function isFilecoinProvider(record) {
  if (!record.protocols) return false
  for (const p of record.protocols) {
    if (FILECOIN_PROTOCOLS.has(p)) return true
  }
  return false
}

export function classifyProviders(records) {
  const filecoin = []
  const ipfsOnly = []
  for (const r of records) {
    if (isFilecoinProvider(r)) filecoin.push(r)
    else ipfsOnly.push(r)
  }
  return {
    total: records.length,
    filecoin: filecoin.length,
    ipfs_only: ipfsOnly.length,
    filecoin_provider_ids: filecoin.map((r) => r.id),
  }
}
