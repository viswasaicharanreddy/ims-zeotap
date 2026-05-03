#!/usr/bin/env node
/**
 * IMS Failure Simulation Script
 * Simulates: RDBMS outage → MCP cascade failure → Cache degradation
 * Usage: node simulate-failure.js [--host http://localhost:4000] [--burst]
 */

const API = process.argv.includes('--host')
  ? process.argv[process.argv.indexOf('--host') + 1]
  : 'http://localhost:4000';

const BURST = process.argv.includes('--burst');

const FAILURE_SCENARIO = [
  // Phase 1: RDBMS failure (P0)
  {
    componentId: 'RDBMS_PRIMARY_01',
    componentType: 'RDBMS',
    errorCode: 'PG_CONN_REFUSED',
    message: 'Connection refused to primary PostgreSQL node - disk I/O saturation detected',
    severity: 'P0',
    metadata: { host: 'pg-primary-01', port: 5432, disk_util: '99.8%' },
  },
  {
    componentId: 'RDBMS_PRIMARY_01',
    componentType: 'RDBMS',
    errorCode: 'PG_REPLICATION_LAG',
    message: 'Replication lag exceeded 30s on replica pg-replica-02',
    severity: 'P0',
    metadata: { lag_seconds: 37, replica: 'pg-replica-02' },
  },
  // Phase 2: Cascade to MCP Host
  {
    componentId: 'MCP_HOST_CLUSTER_A',
    componentType: 'MCP_HOST',
    errorCode: 'MCP_DB_TIMEOUT',
    message: 'MCP host cannot reach RDBMS - requests timing out after 5000ms',
    severity: 'P1',
    metadata: { timeout_ms: 5000, queue_depth: 1450 },
  },
  {
    componentId: 'MCP_HOST_CLUSTER_A',
    componentType: 'MCP_HOST',
    errorCode: 'MCP_CIRCUIT_OPEN',
    message: 'Circuit breaker OPEN on MCP_HOST_CLUSTER_A - 50% error rate threshold exceeded',
    severity: 'P1',
    metadata: { error_rate: 0.52, threshold: 0.5 },
  },
  // Phase 3: API degradation
  {
    componentId: 'API_GATEWAY_01',
    componentType: 'API',
    errorCode: 'HTTP_503',
    message: 'API Gateway returning 503 - upstream MCP cluster unavailable',
    severity: 'P1',
    metadata: { upstream: 'MCP_HOST_CLUSTER_A', error_rate: '0.45' },
  },
  // Phase 4: Cache eviction storm
  {
    componentId: 'CACHE_CLUSTER_01',
    componentType: 'CACHE',
    errorCode: 'REDIS_OOM',
    message: 'Redis cache memory pressure - eviction rate 50k keys/min, hit rate dropped to 12%',
    severity: 'P2',
    metadata: { eviction_rate: 50000, hit_rate: 0.12, memory_used_mb: 248 },
  },
  {
    componentId: 'CACHE_CLUSTER_01',
    componentType: 'CACHE',
    errorCode: 'REDIS_OOM',
    message: 'Redis maxmemory limit reached - writes being rejected',
    severity: 'P2',
    metadata: { memory_used_mb: 256, maxmemory_mb: 256 },
  },
  // Phase 5: Queue backup
  {
    componentId: 'ASYNC_QUEUE_MAIN',
    componentType: 'QUEUE',
    errorCode: 'QUEUE_DEPTH_HIGH',
    message: 'Message queue depth at 45,000 - consumers stalled waiting for DB writes',
    severity: 'P1',
    metadata: { depth: 45000, consumers_active: 2, consumers_stalled: 8 },
  },
  // Phase 6: NoSQL writes failing
  {
    componentId: 'NOSQL_MONGO_RS',
    componentType: 'NOSQL',
    errorCode: 'MONGO_WRITE_FAIL',
    message: 'MongoDB write concern majority not achieved - 2/3 nodes unreachable',
    severity: 'P2',
    metadata: { nodes_up: 1, nodes_total: 3, write_concern: 'majority' },
  },
];

async function post(path, body) {
  const resp = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: resp.status, data: await resp.json() };
}

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function simulateDebounce() {
  console.log('\n📍 Phase 5: Sending 100 signals for CACHE_CLUSTER_01 (debounce test)...');
  const bulk = Array.from({ length: 100 }, (_, i) => ({
    componentId: 'CACHE_CLUSTER_01',
    componentType: 'CACHE',
    errorCode: 'REDIS_OOM',
    message: `Cache error burst signal #${i + 1}`,
    severity: 'P2',
  }));
  const { data } = await post('/api/ingest/signals/bulk', bulk);
  console.log(`   → Accepted: ${data.accepted}, Dropped: ${data.dropped}`);
  console.log('   → Expect: 1 work item with 100+ signals (debounce window = 10s)');
}

async function run() {
  console.log(`\n🚨 IMS Failure Simulation`);
  console.log(`   API: ${API}`);
  console.log(`   Mode: ${BURST ? 'BURST' : 'Sequential'}\n`);

  // Check health
  const health = await fetch(`${API}/health`).then(r => r.json()).catch(() => null);
  if (!health || health.status !== 'ok') {
    console.error('❌ Backend not healthy. Start it with: docker compose up');
    process.exit(1);
  }
  console.log('✅ Backend healthy\n');

  if (BURST) {
    // Send all at once via bulk
    console.log(`📦 Sending ${FAILURE_SCENARIO.length} signals in bulk...`);
    const { data } = await post('/api/ingest/signals/bulk', FAILURE_SCENARIO);
    console.log(`   → Accepted: ${data.accepted}, Dropped: ${data.dropped}`);
  } else {
    // Sequential with delay for dramatic effect
    for (let i = 0; i < FAILURE_SCENARIO.length; i++) {
      const s = FAILURE_SCENARIO[i];
      const phases = ['RDBMS Failure', 'RDBMS Failure', 'MCP Cascade', 'MCP Cascade',
                      'API Degradation', 'Cache Storm', 'Cache Storm', 'Queue Backup', 'NoSQL Writes'];
      const phase = phases[i] || '';
      console.log(`📡 [${s.severity}] ${phase}: ${s.errorCode}`);
      const { status, data } = await post('/api/ingest/signal', s);
      console.log(`   → HTTP ${status} | Signal ID: ${data.id || data.error}`);
      await sleep(800);
    }
  }

  await sleep(1500);
  await simulateDebounce();

  console.log('\n✅ Simulation complete!');
  console.log(`   → Open http://localhost:3000 to view the incident dashboard`);
  console.log(`   → Work items should appear within a few seconds\n`);
}

run().catch(console.error);
