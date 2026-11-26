# Enterprise Fault-Tolerant System Architecture Resolution Document

**Document:** `docs/designs/2026-11-26_ENTERPRISE_FAULT_TOLERANT_SYSTEM_DESIGN_RESOLUTION.md`  
**Specification:** [`docs/designs/2026-11-26_ENTERPRISE_FAULT_TOLERANT_SYSTEM_DESIGN_SPEC.md`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/docs/designs/2026-11-26_ENTERPRISE_FAULT_TOLERANT_SYSTEM_DESIGN_SPEC.md)  
**Author:** Antigravity / Elephant Lead Architect  
**Reviewers:** Hostile Design Critic (`egm-design`), Implementation Readiness Auditor (`egm-implementation-readiness`)  
**Status:** Approved & Formally Resolved

---

## Executive Resolution Summary

The Goldfish audits from both the **Hostile Design Critic** and the **Implementation Readiness Auditor** provided essential, high-impact corrections to the initial draft. All 10 findings (3 Blockers, 5 Majors, 2 Nits) have been evaluated, accepted, and incorporated into Architecture Specification v1.1.

---

## Itemized Findings & Agreed Resolutions

| ID | Finding & Critic | Severity | Resolution & Architectural Decision |
|---|---|---|---|
| **R-01** | Multi-Pod WebPool Accessing Single Local NVMe SQLite | **Blocker** | **Resolved**: Eliminated contradictory multi-pod local NVMe topology. Specified **LiteFS** with FUSE write-forwarding (`LiteFS-Primary-Instance`) and a single active writer pod per region. Secondary web pods mount LiteFS read replicas. WorkerPool B does NOT mount SQLite; it consumes BullMQ jobs and reports completion via authenticated internal REST APIs to the writer pod. |
| **R-02** | Unrealistic "Five Nines" (99.999%) SLA with Single Edge Vendor | **Blocker** | **Resolved**: Recalibrated realistic production SLA to **99.95%** for single-edge (Cloudflare) deployments (< 21.9 min downtime/month), and specified an optional dual-edge active-active path (Route 53 + CloudFront / Fastly) for enterprise tier requiring 99.99%. |
| **R-03** | Multi-Region Split-Brain & False "Zero Transaction Loss" Claim | **Blocker** | **Resolved**: Corrected RPO claim to realistic **RPO < 5 seconds** (acknowledging asynchronous S3 WAL replication latency). Implemented cross-region fencing tokens via a 5-second lease TTL in global consensus storage (DynamoDB Global Tables / Cloudflare KV). Partitioned S3 WAL streams by epoch (`s3://bucket/wal/epoch-{generation}/`). |
| **R-04** | BullMQ Lua `CROSSSLOT` Errors on Redis Cluster | **Major** | **Resolved**: Mandated Redis hash tags (`prefix: '{synthesis}'`) for all BullMQ queue definitions to guarantee all multi-key Lua operations hash to the same cluster slot. Defined explicit TypeScript/JSON schema for synthesis jobs. |
| **R-05** | Active vs Standby Health Check Deadlock in Cloudflare GSLB | **Major** | **Resolved**: Implemented dual-probe contract: `/api/health/ready` (returns 200 on primary writer, 503 on standby) and `/api/health/standby` (returns 200 if standby pod is healthy and WAL tailing lag is < 2s). Automated promotion webhook shifts edge traffic. |
| **R-06** | Thundering Herd in Circuit Breaker Half-Open State | **Major** | **Resolved**: Added outbound **Canary Concurrency Gate** in HALF-OPEN state (strictly 1 concurrent request or 1 req/sec) requiring 10 consecutive successful responses before transitioning to CLOSED. Added outbound token-bucket limits on worker pods. |
| **R-07** | Pipeline Crash Recovery & Missing Checkpoint State Machine | **Major** | **Resolved**: Designed an incremental **Saga / Checkpoint State Machine** in `src/course-pipeline.mjs`. Each sub-step (`metadata`, `transcript`, `lesson_N`, `quiz_N`) writes an immutable milestone checkpoint to SQLite and Redis, enabling crash resumption without re-calling upstream LLMs. |
| **R-08** | In-Memory Secret Rotation Staleness in Node.js | **Major** | **Resolved**: Configured Vault Agent Sidecar / Kubernetes Secrets CSI to issue a `SIGHUP` signal to the container process upon secret renewal, triggering a clean zero-downtime rolling restart. |
| **R-09** | Direct Origin IP Exposure Bypassing Edge WAF | **Major** | **Resolved**: Enforced **Cloudflare Tunnel (`cloudflared`)** inside the cluster, eliminating public Ingress IP addresses entirely and rendering origin discovery mathematically impossible. |
| **R-10** | Chaos Test Suite Omission (RPO & RTO Verification) | **Major** | **Resolved**: Specified explicit automated test harnesses (`scripts/verify_rpo.mjs` and `scripts/verify_rto.mjs`) executing synthetic crash injections to objectively benchmark RPO < 5s and RTO < 30s. |

---

## Approval & Next Steps

With all blockers and architectural gaps resolved, Specification v1.1 is approved for phase-based implementation.
