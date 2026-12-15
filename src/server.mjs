import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as Stellar from '@stellar/stellar-sdk';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HORIZON = 'https://horizon-testnet.stellar.org';
const server = new Stellar.Horizon.Server(HORIZON);
const STATE = path.join(__dirname, '..', '.demo-state.json');
const PORT = process.env.PORT || 4173;

const load = () => fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : null;
const save = s => fs.writeFileSync(STATE, JSON.stringify(s, null, 2), { mode: 0o600 });

async function friendbot(pub) {
  const r = await fetch(`https://friendbot.stellar.org?addr=${encodeURIComponent(pub)}`);
  if (!r.ok && r.status !== 400) throw new Error(`Friendbot ${r.status}`);
  return r.status;
}
async function balance(pub) {
  try {
    const a = await server.loadAccount(pub);
    return a.balances.find(b => b.asset_type === 'native')?.balance ?? '0';
  } catch { return '0'; }
}
async function pay(fromSecret, toPub, amount, memo) {
  const kp = Stellar.Keypair.fromSecret(fromSecret);
  const acct = await server.loadAccount(kp.publicKey());
  const tx = new Stellar.TransactionBuilder(acct, {
    fee: Stellar.BASE_FEE, networkPassphrase: Stellar.Networks.TESTNET,
  }).addOperation(Stellar.Operation.payment({
    destination: toPub, asset: Stellar.Asset.native(), amount: String(amount),
  })).addMemo(Stellar.Memo.text(memo.slice(0, 28))).setTimeout(60).build();
  tx.sign(kp);
  const res = await server.submitTransaction(tx);
  return res.hash;
}

async function initDemo() {
  let s = load();
  if (s) return s;
  const names = ['Andi', 'Budi', 'Citra', 'Dewi'];
  const members = names.map(name => {
    const kp = Stellar.Keypair.random();
    return { name, publicKey: kp.publicKey(), secret: kp.secret() };
  });
  const poolKp = Stellar.Keypair.random();
  s = {
    pool: { publicKey: poolKp.publicKey(), secret: poolKp.secret() },
    members, round: 1, potPerMember: '10', contributions: [], payouts: [],
    createdAt: new Date().toISOString(),
  };
  save(s);
  for (const m of [...members, s.pool]) await friendbot(m.publicKey);
  return s;
}

async function publicState() {
  const s = await initDemo();
  const members = [];
  for (const m of s.members) members.push({ name: m.name, publicKey: m.publicKey, balance: await balance(m.publicKey) });
  return {
    network: 'Stellar Testnet', pool: s.pool.publicKey, poolBalance: await balance(s.pool.publicKey),
    members, round: s.round, potPerMember: s.potPerMember,
    nextRecipient: s.members[(s.round - 1) % s.members.length].name,
    contributions: s.contributions, payouts: s.payouts,
  };
}

const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };

const app = http.createServer(async (req, res) => {
  try {
    if (req.url === '/api/state') return json(res, 200, await publicState());
    if (req.url === '/api/contribute' && req.method === 'POST') {
      const s = await initDemo(); const hashes = [];
      for (const m of s.members) {
        const hash = await pay(m.secret, s.pool.publicKey, s.potPerMember, `arisan-r${s.round}-${m.name}`);
        hashes.push({ member: m.name, hash });
        s.contributions.push({ round: s.round, member: m.name, amount: s.potPerMember, hash, at: new Date().toISOString() });
      }
      save(s); return json(res, 200, { ok: true, hashes });
    }
    if (req.url === '/api/payout' && req.method === 'POST') {
      const s = await initDemo();
      const recipient = s.members[(s.round - 1) % s.members.length];
      const amount = String(Number(s.potPerMember) * s.members.length);
      const hash = await pay(s.pool.secret, recipient.publicKey, amount, `arisan-payout-r${s.round}`);
      s.payouts.push({ round: s.round, recipient: recipient.name, amount, hash, at: new Date().toISOString() });
      s.round += 1; save(s);
      return json(res, 200, { ok: true, recipient: recipient.name, amount, hash });
    }
    const file = path.join(__dirname, '..', 'public', 'index.html');
    res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(fs.readFileSync(file));
  } catch (e) { json(res, 500, { error: String(e?.response?.data?.extras?.result_codes || e.message || e) }); }
});
app.listen(PORT, () => console.log(`Arisan Stellar demo: http://localhost:${PORT}`));
