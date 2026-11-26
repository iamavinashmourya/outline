# Enterprise Fault-Tolerant & Zero-Downtime System Architecture Specification (v1.1)

**Status:** Approved & Implementation-Ready (Post EGM Goldfish Review & Resolution)  
**Author:** Antigravity / Elephant Lead Enterprise Architect  
**Reviewers:** Hostile Design Critic (`egm-design`), Implementation Readiness Auditor (`egm-implementation-readiness`)  
**Resolution Document:** [`docs/designs/2026-11-26_ENTERPRISE_FAULT_TOLERANT_SYSTEM_DESIGN_RESOLUTION.md`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/docs/designs/2026-11-26_ENTERPRISE_FAULT_TOLERANT_SYSTEM_DESIGN_RESOLUTION.md)  
**Target Availability:** 99.95% (< 21.9 min downtime/month) for single-edge; 99.99% for dual-edge  
**Target RPO / RTO:** RPO < 5 Seconds | RTO < 30 Seconds  
**Security Standard:** Zero-Trust Architecture (NIST SP 800-207, CIS Benchmark Level 2, SOC 2 Type II)  
**Target Systems:** Outline Platform Core (`server.mjs`, `src/db.mjs`, `src/course-pipeline.mjs`, `deploy/`)

---

## 1. Executive Summary & Problem Diagnosis

### 1.1 The High-Availability Challenge in Modern AI EdTech
Enterprise education platforms experience distinct failure modes:
1. **Upstream AI API Fragility**: Heavy dependence on third-party foundational models (NVIDIA NIM, YouTube APIs, transcription providers) means third-party rate limits (HTTP 429), latency spikes (10s to 60s), or upstream outages directly threaten application availability.
2. **Stateful Database Contention**: High-write workloads during course synthesis (thousands of generated tokens and lesson updates) combined with concurrent student video progress updates create database lock contention if not carefully decoupled.
3. **Single-Region Catastrophic Failure**: Natural disasters, fiber cuts, or cloud provider availability zone outages can bring down single-region deployments without automated multi-region failover.
4. **Cascading Failure & Resource Starvation**: A spike in long course generation builds (e.g. multiple 50-video playlists) can exhaust Node.js event loops, saturating memory and CPU, which starves interactive student learning traffic.

```mermaid
flowchart TD
    subgraph Edge ["Tier 1: Global Anycast & Cloudflare Tunnel"]
        DNS[Cloudflare Anycast DNS & GSLB] --> WAF[Cloudflare Edge WAF & DDoS Scrubbing]
        WAF --> Tunnel[Cloudflare Tunnel: Zero Public Ingress IP]
    end

    subgraph MultiRegion ["Tier 2: Multi-Region Active/Standby Compute"]
        Tunnel -->|Primary Route: Active| ClusterA["Primary Region: us-east-1 (EKS/GKE)"]
        Tunnel -.->|Failover Route: Standby < 30s| ClusterB["Hot Standby: eu-central-1 (EKS/GKE)"]
    end

    subgraph ClusterA_Details ["Inside Primary Region (Multi-AZ)"]
        Ingress[Cluster Internal Ingress + mTLS] --> WriterPod["Single-Writer Leader Pod (Node.js)"]
        Ingress --> ReadPods["Auto-Scaled Read Pods (LiteFS FUSE)"]
        WorkerPool["Synthesis Worker Pods (Bulkheaded Compute)"]
    end

    subgraph StorageTier ["Tier 3: Never-Fault Distributed Storage"]
        WriterPod -->|Local WAL Commits| LiteFS_Primary[LiteFS Primary Instance]
        LiteFS_Primary -->|Replicate WAL| ReadPods
        LiteFS_Primary -->|Stream Epoch WAL < 5s| S3[AWS S3 / Cloudflare R2 Bucket]
        S3 -->|Continuous Standby Tail| LiteFS_Standby[LiteFS Standby in eu-central-1]
    end

    subgraph EventTier ["Tier 4: Decoupled Queue Fabric"]
        WriterPod --> Redis[(Redis Sentinel / Clustered with Hash Tags)]
        Redis --> BullMQ["BullMQ Queue ({synthesis}:*)"]
        BullMQ --> WorkerPool
        WorkerPool -->|REST/gRPC Batch Writes| WriterPod
    end
```

---

## 2. Core Architectural Pillars

### Pillar 1: Global Anycast Routing, Cloudflare Tunnel & Edge Defense (Tier 1)
- **Zero Public Origin Exposure (Cloudflare Tunnel)**: The Kubernetes cluster exposes **no public IPv4/IPv6 ingress ports**. Origin pods connect outbound to Cloudflare edge daemon (`cloudflared`), rendering direct-to-IP DDoS and WAF-bypass attacks physically impossible.
- **Dual-Probe Edge Failover Contract**:
  - `/api/health/ready`: Returns `200` only on the active primary cluster; returns `503` on standby pods.
  - `/api/health/standby`: Monitored by Cloudflare GSLB to verify that Region B's warm replica is healthy and WAL tailing lag is `< 2s`.
  - When Region A fails 2 consecutive checks, Cloudflare edge triggers an authenticated webhook to Region B's promotion endpoint before shifting traffic.
- **Edge Security & Rate Limiting**:
  - TLS 1.3 enforced with strict ciphers (ChaCha20-Poly1305, AES-GCM).
  - HSTS enabled with `max-age=63072000; includeSubDomains; preload`.
  - Granular token bucket rate-limiting at edge: Max 10 requests/min per IP on `/api/courses` synthesis triggers; max 5 requests/min on `/api/contact`.

---

### Pillar 2: Multi-Region Bulkheaded Compute Fabric (Tier 2)
To guarantee that background AI synthesis jobs never starve active learners watching lessons:
- **Bulkheading Architecture**:
  - **Pool A: Interactive Web Services (Learner-Facing)**:
    - Dedicated to lesson playback, notes, quiz submissions, and navigation.
    - Low-latency, memory-optimized pods (`requests: cpu: 500m, mem: 512Mi`, `limits: cpu: 2000m, mem: 2048Mi`).
    - Horizontally scaled using KEDA / HPA based on active HTTP requests and WebSocket connections.
  - **Pool B: Background Synthesis Workers (Asynchronous Compute)**:
    - Dedicated to transcript parsing, NVIDIA NIM LLM requests, and curriculum generation.
    - Compute-optimized, isolated worker pods running on distinct Kubernetes node groups.
    - WorkerPool B communicates solely via BullMQ; progress updates and generated lesson completions are posted back to the Primary Writer via internal authenticated endpoints.
- **Node Auto-Provisioning**: Karpenter dynamically spins up spot/on-demand worker nodes in < 45 seconds when build queues surge.

---

### Pillar 3: Distributed State & The Never-Fault Storage Tier (Tier 3)

#### Architecture: Distributed SQLite with LiteFS & Epoch-Based S3 Streaming
1. **Single-Writer Leader Pod Architecture**:
   - Exactly one pod per cluster is elected as the **Primary Writer** via LiteFS distributed leases.
   - Secondary WebPool pods run **LiteFS Read Replicas** mounting the FUSE filesystem for local sub-millisecond read access. Write requests arriving at replica pods are transparently forwarded to the primary writer (`LiteFS-Primary-Instance`).
2. **Cross-Region Split-Brain Fencing**:
   - Primary Region A must periodically renew a cross-region lease in global consensus storage (e.g., DynamoDB Global Tables or Cloudflare KV with strong consistency) every 3 seconds.
   - If Region A fails to renew its lease within **5 seconds**, it immediately remounts the local database as read-only and pauses BullMQ consumers.
   - S3 WAL frame commits are strictly partitioned by epoch generation ID:
     `s3://outline-backups/wal/epoch-{generation_id}/`
     This prevents concurrent WAL streams from colliding or corrupting the recovery journal.
3. **Write-Coalescing & Batching**:
   - High-frequency student heartbeat and video playback tracking events are buffered in Redis and flushed to SQLite in atomic batches (`BEGIN IMMEDIATE ... COMMIT`) every 10 seconds, eliminating write-lock contention.

---

### Pillar 4: Asynchronous Decoupling, Circuit Breakers & DLQs (Tier 4)

1. **Redis Hash Tag Partitioning**:
   - BullMQ queue keys enforce Redis hash tags: `{synthesis}:queue`, `{synthesis}:jobs`, `{synthesis}:events`. This guarantees that all multi-key Lua scripts hash to the same cluster slot, completely eliminating `CROSSSLOT` runtime errors.
2. **Circuit Breaker with Half-Open Canary Gate**:
   - Tracks rolling 60-second error rates for each upstream provider (`requestNvidiaChat`, `fetchYouTubeSource`, `sendEmail`).
   - If error rate exceeds **50%** or 5 consecutive timeouts occur, circuit trips to **OPEN**.
   - After a 30-second cooldown, circuit transitions to **HALF-OPEN**.
   - **Canary Concurrency Gate**: In HALF-OPEN state, exactly **1 request at a time** is admitted. Only after **10 consecutive successful 200 OK responses** does the circuit transition back to **CLOSED**.
3. **Saga / Checkpoint State Machine**:
   - Long-running course builds maintain an immutable checkpoint token in SQLite:
     `stage: 'metadata' | 'transcript' | 'lesson_N' | 'quiz_N' | 'completed'`.
   - If a worker crashes or is evicted, the retry worker inspects the checkpoint and resumes from the exact incomplete milestone without re-calling upstream LLMs for already-generated lessons.

---

### Pillar 5: Zero-Trust Security Architecture (Tier 5)

1. **Service-to-Service mTLS & Identity**:
   - All internal pod-to-pod communication is encrypted with mutual TLS (mTLS) via SPIFFE/SPIRE X.509 certificates rotated every 12 hours.
2. **Ephemeral, Immutable Container Runtimes**:
   - Root filesystem is strictly read-only (`readOnlyRootFilesystem: true`).
   - Dedicated `volumeMounts` for `/app/data` (LiteFS FUSE mount) and `/tmp` (`emptyDir`).
   - All Linux kernel capabilities dropped (`capabilities: drop: ["ALL"]`).
   - Non-root user (UID 1000).
3. **Hot Secret Rotation via SIGHUP**:
   - Vault Agent Sidecar rotates secrets every 30 days and sends a `SIGHUP` signal to the Node.js process, triggering an internal configuration reload without dropping in-flight learner requests.
4. **Browser Security & Frame Protection**:
   - Strict CSP: `default-src 'self'; script-src 'self'; frame-ancestors 'none';`.
   - Cross-Origin-Opener-Policy (`same-origin`) and Cross-Origin-Resource-Policy (`same-origin`).

---

### Pillar 6: SRE Observability & Distributed Tracing (Tier 6)

1. **W3C Distributed Tracing (`X-Request-Id` / `traceparent`)**:
   - Full trace propagation from Cloudflare Edge -> Ingress -> Controller -> SQLite -> Upstream APIs.
   - Built-in synchronous wrapper in `src/db.mjs` instruments SQLite queries with OpenTelemetry spans.
2. **Prometheus Metrics Engine**:
   - Live metrics exposed at `/metrics` (request count, latency summary, heap bytes, active builds).
3. **Multi-Window Multi-Burn-Rate Alerting**:
   - 14.4x burn rate (2% error budget in 1 hour) -> P1 Critical Page.
   - 6x burn rate (5% error budget in 6 hours) -> P2 Urgent Ticket.

---

### Pillar 7: Disaster Recovery Verification & Chaos Engineering (Tier 7)

- **Target Metrics**: RPO < 5 Seconds | RTO < 30 Seconds.
- **Automated Chaos Test Harnesses**:
  - **`scripts/verify_rpo.mjs`**: Synthetic canary writer commits records every 50ms. Injects `kill -9` on primary writer pod. Promotes standby and asserts `(crash_time - max_timestamp) <= 5000ms`.
  - **`scripts/verify_rto.mjs`**: Synthetic external prober checks `/api/health/ready` every 200ms. Injects network blackhole on Region A. Measures exact elapsed time until Region B responds with valid course data. Asserts `total_failover_duration <= 30000ms`.

---

## 3. Five-Stage Zero-Downtime Rollout Runbook

1. **Stage 1 (Baseline Verification)**:
   - Run `npm run backup` to generate initial baseline snapshot.
   - Provision S3/R2 bucket with Object Lock and SSE-KMS via Terraform.
2. **Stage 2 (LiteFS / Streaming Ingestion)**:
   - Deploy LiteFS sidecar alongside standalone application in passive streaming mode.
   - Verify initial replication stream to S3.
3. **Stage 3 (Queue Decoupling)**:
   - Deploy Redis Sentinel cluster with `{synthesis}:*` hash tags.
   - Migrate in-memory `queuedBuilds` to BullMQ consumers.
4. **Stage 4 (Hot Standby Verification)**:
   - Provision Region B cluster with LiteFS standby replica continuously tailing S3 WAL frames.
   - Verify `/api/health/standby` returns 200 and tailing lag is < 2s.
5. **Stage 5 (Edge Cutover & Canary Verification)**:
   - Establish Cloudflare Tunnels in both regions.
   - Route 10% canary traffic through Cloudflare GSLB. Verify zero 5xx errors across error budgets before shifting 100% of global traffic.
