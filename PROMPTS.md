# Prompts, Spec & Planning Notes

This document captures the planning, spec breakdown, and key design decisions made during development of the IMS.

---

## Specification Analysis

### Assignment Requirements → Implementation Mapping

| Requirement | Implementation |
|------------|---------------|
| High-throughput signal ingestion (10k/s) | Ring Buffer (50k cap) + async batch consumer |
| Debounce: 100 signals → 1 Work Item | `debounceMap` with 10s setTimeout per componentId |
| Raw signal audit log (NoSQL) | MongoDB with TTL index, compound indexes |
| Structured Work Items (transactional) | PostgreSQL with `FOR UPDATE` row locking |
| Hot-path dashboard cache | Redis with 10s TTL, LRU eviction |
| Timeseries aggregations | `signal_timeseries` table with `date_trunc('minute')` |
| Alert Strategy Pattern | `AlertStrategy` interface + `RDBMSAlertStrategy`, `CacheAlertStrategy`, etc. |
| State Pattern for lifecycle | `WorkItemStateMachine` with explicit transition table |
| Mandatory RCA for CLOSED | State machine `validateRCA()` called on `CLOSED` transition |
| MTTR Calculation | `calculateMTTR(start, end)` in minutes, stored in `rca_records` |
| Async processing | Node.js event loop + Promise.allSettled batch processing |
| Rate limiting | express-rate-limit: 1000/s on ingest, 200/min on API |
| `/health` endpoint | Component-level checks for PG, Mongo, Redis + pipeline state |
| Throughput metrics | Console logging every 5s from `IngestionPipeline` |
| Retry logic for DB writes | MongoDB retry with exponential backoff (3 attempts) |
| Frontend: Live Feed | React + WebSocket hook, auto-refresh every 30s |
| Frontend: Incident Detail | Signals tab (from MongoDB) + status timeline + RCA form |
| Frontend: RCA Form | Datetime pickers, category dropdown, text areas with validation |

---

## Key Design Decisions

### Why Node.js over Python/Go?
- Native async I/O perfectly suited for the event-driven signal ingestion model
- Single-threaded event loop avoids shared-memory concurrency bugs
- TypeScript provides type safety without runtime overhead

### Why Ring Buffer vs Message Queue (Kafka/RabbitMQ)?
- Kafka/RabbitMQ add operational complexity for a single-service assignment
- A Ring Buffer gives equivalent backpressure semantics in-process
- In production, the Ring Buffer would be replaced with a Kafka topic

### PostgreSQL for Work Items (not MongoDB)
- Work item state transitions MUST be transactional (no partial updates)
- `FOR UPDATE` row locking prevents race conditions on concurrent status changes
- `rca_records` FK constraint enforces referential integrity

### MongoDB for Signals
- Schema flexibility: signal `metadata` varies by component type
- High write throughput without needing ACID
- TTL index auto-expires old signals (30 days) without a cron job

### Redis Cache Strategy
- Dashboard state is read on every UI refresh; Redis prevents thundering-herd on PG
- Invalidated on every work item update or RCA submission
- Graceful degradation: if Redis is down, falls back to direct PG query

### Debounce Window (10 seconds)
- Matches the spec requirement exactly
- In-memory map is sufficient for single-process; in multi-node, would use Redis SETNX

---

## State Machine Transition Table

```
OPEN        → INVESTIGATING   ✓
OPEN        → RESOLVED        ✗ (must go through INVESTIGATING)
OPEN        → CLOSED          ✗ (must go through full lifecycle)
INVESTIGATING → RESOLVED      ✓
INVESTIGATING → CLOSED        ✗ (must have RESOLVED status + RCA)
RESOLVED    → CLOSED          ✓ (requires valid RCA object)
CLOSED      → anything        ✗ (terminal state)
```

---

## RCA Validation Rules

1. `incidentStart` must be present (ISO 8601)
2. `incidentEnd` must be present (ISO 8601)
3. `incidentEnd` must be strictly after `incidentStart`
4. `rootCauseCategory` must be non-empty
5. `fixApplied` must be ≥ 10 characters
6. `preventionSteps` must be ≥ 10 characters

Failure on any rule returns HTTP 422 with a descriptive error message.

---

## Backpressure Design

```
Signal → Ring Buffer → Consumer
           ↓
      isFull? → HTTP 429
```

The key insight: database write latency must NEVER propagate back to the HTTP layer.
The Ring Buffer acts as the circuit breaker. Clients receiving 429 should:
1. Stop sending for 1 second
2. Retry with exponential backoff (1s, 2s, 4s, 8s…)
3. Batch signals and use `/bulk` endpoint for efficiency

---

## Security Considerations

- `helmet` sets security headers (CSP, HSTS, X-Frame-Options, etc.)
- CORS restricted to `FRONTEND_URL` environment variable
- All user inputs validated with `express-validator` before processing
- Rate limiting prevents DDoS on ingestion endpoint
- No raw SQL string interpolation — all queries use parameterized `$1, $2…` placeholders
- Docker containers run as non-root (node:alpine base image)
