import { computeCidForBytes } from './cid.js'
import { findProviders } from './providers.js'
import { classifyProviders } from './filecoin.js'

const KNOWN_CIDS = [
  {
    cid: 'bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi',
    label: 'IPFS welcome content (small text)',
  },
  {
    cid: 'bafkreidon73zkcrwdb5iafqtijxildoonbwzpv7dyd6ef3qdgads2jc4su',
    label: 'IPFS docs example file',
  },
]

export async function runSelfTest(opts) {
  console.log('cairn self-test\n')

  process.stdout.write('  [1] local CID computation determinism ... ')
  const content = new TextEncoder().encode('Hello, IPFS!\n')
  const cidA = await computeCidForBytes(content)
  const cidB = await computeCidForBytes(content)
  if (cidA !== cidB) {
    console.log(`FAIL (${cidA} != ${cidB})`)
    process.exit(1)
  }
  console.log(`ok (${cidA})`)

  process.stdout.write(
    `  [2] routing endpoint reachability (${opts.routingEndpoint}) ... `,
  )
  let routingReachable = false
  try {
    const probe = await findProviders(cidA, {
      cap: 5,
      timeoutMs: 10000,
      endpoint: opts.routingEndpoint,
    })
    routingReachable = true
    console.log(`ok (${probe.length} provider(s) for our just-computed CID)`)
  } catch (e) {
    console.log(`unreachable (${e.message}) — skipping network-dependent checks`)
  }

  if (!routingReachable) {
    console.log('\nSelf-test complete (offline; CID computation verified).')
    return
  }

  console.log('  [3] known-replicated CIDs (informational, no pass/fail):')
  for (const t of KNOWN_CIDS) {
    process.stdout.write(`      - ${t.label}\n        ${t.cid} ... `)
    try {
      const providers = await findProviders(t.cid, {
        cap: opts.providerCap,
        timeoutMs: opts.timeout * 1000,
        endpoint: opts.routingEndpoint,
      })
      const cls = classifyProviders(providers)
      console.log(
        `${cls.total} provider(s) (${cls.filecoin} Filecoin SP, ${cls.ipfs_only} IPFS-only)`,
      )
    } catch (e) {
      console.log(`error: ${e.message}`)
    }
  }

  console.log('\nSelf-test complete.')
}
