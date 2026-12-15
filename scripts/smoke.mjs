// Smoke test: verify pool account + known txs exist & succeeded on Stellar testnet.
// Usage: npm test   (no secrets, read-only Horizon calls)
const H = 'https://horizon-testnet.stellar.org';
const POOL = 'GBJCTVNK6QHAYCREUH5NKDPPRB7NRHI7HCIHNQ3LE7RIJNL7XTBZUV44';
const TXS = [
  '4d6b6162047f31628d8e88cd5062894975d9c164184cd208772cb5217e4d5ad1',
  '86786f68f63011e87d23f74c9a10da1e829bc7c44b948f3cb4ac4957fa341116',
  '86989c0bd875d5712722dc985b2748f24042f99a8d3f192ff0b398aaa22882c0',
  '962eb06f73bcce8d9689df49c11c4ebfd18949109eafbf96a501436fa7afbbd0',
  '999e63e3ce453ecade399adc628ee960598ef5d3910138e598b37f1ab5ffa07f',
  '24f3ef6887a3c8ef4d36aef07d5650acbc7e463825042589f844450e2bac6d0e',
];
let fail = 0;
const pool = await fetch(`${H}/accounts/${POOL}`);
console.log(pool.ok ? `PASS pool account exists (${POOL.slice(0,8)}…)` : 'FAIL pool account');
if (!pool.ok) fail++;
for (const h of TXS) {
  const r = await fetch(`${H}/transactions/${h}`);
  const j = r.ok ? await r.json() : {};
  const ok = r.ok && j.successful === true;
  console.log(`${ok ? 'PASS' : 'FAIL'} tx ${h.slice(0,12)}… memo=${j.memo ?? '-'}`);
  if (!ok) fail++;
}
console.log(fail ? `${fail} FAILURES` : 'ALL SMOKE TESTS PASS');
process.exit(fail ? 1 : 0);
