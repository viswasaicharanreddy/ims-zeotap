#!/usr/bin/env node
/**
 * IMS Load Test - validates 10,000 signals/sec handling
 * Usage: node load-test.js [--rps 1000] [--duration 10]
 */

const API = 'http://localhost:4000';
const RPS = parseInt(process.argv[process.argv.indexOf('--rps') + 1] || '1000');
const DURATION = parseInt(process.argv[process.argv.indexOf('--duration') + 1] || '10');

const COMPONENTS = ['RDBMS_01', 'API_GW_01', 'CACHE_01', 'QUEUE_01', 'NOSQL_01', 'MCP_HOST_01'];
const TYPES = ['RDBMS', 'API', 'CACHE', 'QUEUE', 'NOSQL', 'MCP_HOST'];
const SEVERITIES = ['P0', 'P1', 'P2', 'P3'];

function randomSignal() {
  const idx = Math.floor(Math.random() * COMPONENTS.length);
  return {
    componentId: COMPONENTS[idx],
    componentType: TYPES[idx],
    errorCode: `ERR_${Math.floor(Math.random() * 9999)}`,
    message: `Synthetic load test signal at ${Date.now()}`,
    severity: SEVERITIES[Math.floor(Math.random() * SEVERITIES.length)],
  };
}

async function sendBatch(size) {
  const signals = Array.from({ length: size }, randomSignal);
  const resp = await fetch(`${API}/api/ingest/signals/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(signals),
  });
  return resp.json();
}

async function run() {
  console.log(`\n⚡ IMS Load Test`);
  console.log(`   Target: ${RPS} signals/sec for ${DURATION}s\n`);

  let totalSent = 0;
  let totalAccepted = 0;
  let totalDropped = 0;
  const BATCH = 100;
  const INTERVAL_MS = Math.round((BATCH / RPS) * 1000);

  const start = Date.now();
  const end = start + DURATION * 1000;

  const interval = setInterval(async () => {
    if (Date.now() >= end) {
      clearInterval(interval);
      const elapsed = (Date.now() - start) / 1000;
      console.log(`\n📊 Results:`);
      console.log(`   Duration: ${elapsed.toFixed(1)}s`);
      console.log(`   Total Sent: ${totalSent.toLocaleString()}`);
      console.log(`   Accepted: ${totalAccepted.toLocaleString()}`);
      console.log(`   Dropped: ${totalDropped.toLocaleString()}`);
      console.log(`   Effective RPS: ${Math.round(totalAccepted / elapsed).toLocaleString()}`);
      return;
    }
    try {
      const { accepted = 0, dropped = 0 } = await sendBatch(BATCH);
      totalSent += BATCH;
      totalAccepted += accepted;
      totalDropped += dropped;
      process.stdout.write(`\r   Sent: ${totalSent.toLocaleString()} | Accepted: ${totalAccepted.toLocaleString()} | Dropped: ${totalDropped}`);
    } catch { /* ignore */ }
  }, INTERVAL_MS);
}

run().catch(console.error);
