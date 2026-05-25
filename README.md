# Cairn

> Score local files by decentralized replication; surface candidates for safe garbage collection.

Cairn is a content-addressed redundancy scout. It hashes local files into canonical IPFS CIDs, queries the IPFS routing network to count how widely each CID is replicated, and reports which files are *release-safe* — sufficiently redundant on the network that the local copy is no longer load-bearing.

Used iteratively, Cairn treats the decentralized network as a free cold tier: keep a manifest of CIDs, reclaim local disk, refetch on demand.

## Status

Proof-of-concept. Reads files, computes canonical IPFS CIDs locally with `ipfs-unixfs-importer` (no IPFS daemon required), queries the public delegated routing endpoint for providers, and prints a redundancy report. Not destructive — it never deletes.

## Stack

- **Node.js 20+** — single runtime, cross-platform binaries via Node SEA (Single Executable Applications) on roadmap.
- **`ipfs-unixfs-importer` + `blockstore-core`** — canonical CIDs identical to `ipfs add --cid-version=1`, computed in-process in a memory blockstore.
- **Public delegated routing** (`https://delegated-ipfs.dev/routing/v1/providers/{cid}`) — no daemon, no Helia bootstrap. Configurable endpoint.
- **`commander`** for CLI, **`pretty-bytes`** for output formatting.

All dependencies are maintained by Protocol Labs or the IPFS Shipyard organization.

## Install

```sh
git clone <repo> cairn && cd cairn
npm install
```

## Usage

```sh
# Self-test: verifies CID determinism and routing endpoint reachability,
# and prints provider counts for known-replicated CIDs as a sanity check.
node src/cli.js --selftest

# Scout a directory
node src/cli.js ~/Downloads

# JSON for downstream pipelines
node src/cli.js --json ~/Downloads > report.json

# Stricter threshold (default 5 providers)
node src/cli.js --safe-threshold 12 ~/data

# Point at a different routing endpoint (e.g., local kubo daemon at :5001)
node src/cli.js --routing-endpoint http://127.0.0.1:8090 ~/data
```

Sample output:

```
release-safe    1.42 GB  bafybeiabc...  providers= 18  filecoin=  4  /home/me/Downloads/ubuntu-24.04.iso
keep            3.21 MB  bafybeixyz...  providers=  0  filecoin=  0  /home/me/Downloads/personal-notes.tar
release-safe   42.0 kB  bafybeidef...  providers=  9  filecoin=  1  /home/me/Downloads/some-paper.pdf

Summary: 3 files scanned; 1.43 GB reclaimable if release-safe candidates are removed.
```

## Roadmap

The proof-of-concept is complete. The full project, structured as the six milestones of the NLnet NGI Zero Commons Fund proposal, builds from it:

**Proof-of-concept** *(done)* — CLI scaffold, canonical CID computation, delegated-routing provider lookup, Filecoin storage-provider classification by transport protocol, per-file report, `--json`, self-test.

1. **Diversity-and-sybil-aware replication scorer** — scoring beyond raw provider count: distinct ASNs, geographic spread, observed historical availability, provider class; documented sybil-resistance heuristics.
2. **Filecoin active-deal integration** — query the Filecoin market actor (Lotus RPC) and cross-check Filfox for active deals; weight by deal duration and proof recency; `--filecoin-min` enforced against real deals.
3. **Cross-network adapters** — pluggable adapters for Arweave, Storj, Software Heritage, and generic public mirrors; unified cross-network redundancy score.
4. **Signed manifest and audited deletion workflow** — JSON-LD manifest format; Ed25519 signing; `cairn plan` (dry-run, never deletes) → `cairn apply` (explicit, audited) → manifest output.
5. **Refetch and cross-platform packaging** — `cairn restore <manifest>` round-trip; single-executable releases for Linux, macOS, Windows via Node SEA.
6. **Security review, threat model, 1.0** — sybil / withholding / manifest-tampering / supply-chain analysis; dependency audit; 1.0 release.

**Beyond 1.0** *(future direction)* — a `cairn watch` mode for continuous redundancy monitoring: periodically re-check the CIDs in a manifest and flag when a file's replication is decaying toward a hole, so a fading copy can be re-pinned or refetched *before* it falls through. This reframes Cairn from a one-shot deletion tool into an ongoing archive-health monitor.

## License

Apache-2.0. All outputs are open source under an OSI-recognized license per NLnet NGI Zero Commons Fund requirements.

## Acknowledgements

This work is being developed with prospective support from the [NLnet NGI Zero Commons Fund](https://nlnet.nl/commonsfund/), which funds decentralized public infrastructure under open licenses.
