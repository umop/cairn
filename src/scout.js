import prettyBytes from 'pretty-bytes'
import { computeCidForFile } from './cid.js'
import { findProviders } from './providers.js'
import { classifyProviders } from './filecoin.js'
import { collectFiles } from './walk.js'

export async function runScout(paths, opts) {
  const files = collectFiles(paths, opts.minSize)
  if (files.length === 0) {
    throw new Error('no files matched (check --min-size and that paths exist)')
  }

  const reports = []
  for (const { path, size } of files) {
    let cid
    try {
      cid = await computeCidForFile(path)
    } catch (e) {
      console.error(`[skip] ${path}: ${e.message}`)
      continue
    }
    let records = []
    try {
      records = await findProviders(cid, {
        cap: opts.providerCap,
        timeoutMs: opts.timeout * 1000,
        endpoint: opts.routingEndpoint,
      })
    } catch (e) {
      console.error(`[warn] provider lookup failed for ${cid}: ${e.message}`)
    }
    const cls = classifyProviders(records)
    const releaseSafe =
      cls.total >= opts.safeThreshold && cls.filecoin >= opts.filecoinMin
    reports.push({
      path,
      size_bytes: size,
      cid,
      provider_count: cls.total,
      filecoin_provider_count: cls.filecoin,
      ipfs_only_provider_count: cls.ipfs_only,
      provider_ids: records.map((r) => r.id),
      filecoin_provider_ids: cls.filecoin_provider_ids,
      release_safe: releaseSafe,
    })
  }

  if (opts.json) {
    process.stdout.write(JSON.stringify(reports, null, 2) + '\n')
    return
  }

  let reclaimable = 0
  for (const r of reports) {
    const tag = (r.release_safe ? 'release-safe' : 'keep').padEnd(12)
    const size = prettyBytes(r.size_bytes).padStart(10)
    const total = String(r.provider_count).padStart(3)
    const fc = String(r.filecoin_provider_count).padStart(3)
    console.log(
      `${tag} ${size}  ${r.cid}  providers=${total}  filecoin=${fc}  ${r.path}`,
    )
    if (r.release_safe) reclaimable += r.size_bytes
  }
  console.log(
    `\nSummary: ${reports.length} files scanned; ${prettyBytes(reclaimable)} reclaimable if release-safe candidates are removed.`,
  )
}
