const patterns = ['cycle', 'rapid_onward', 'burst', 'split', 'unusual_behavior', 'irregular_ip'];
const labels = {
  cycle: 'Circular transfer', rapid_onward: 'Rapid onward transfer', burst: 'Burst of transfers',
  split: 'Split into small transfers', unusual_behavior: 'Unusual for this sender', irregular_ip: 'Irregular IP address',
};
const inr = (n) => Math.round(n).toLocaleString('en-IN');
const statuses = ['Open', 'Investigating', 'Escalated', 'Resolved'];

function buildCases() {
  return Array.from({ length: 36 }, (_, i) => {
    const pattern = patterns[i % patterns.length];
    const day = String(1 + (i % 28)).padStart(2, '0');
    const score = 96 - (i % 13) * 3.15;
    const sender = `demo-${String(10020 + (i % 17)).padStart(5, '0')}`;
    const receiver = `demo-${String(20410 + ((i * 7) % 23)).padStart(5, '0')}`;
    const amount = [24800, 97500, 18200, 49900, 125000, 72000][i % 6];
    const timestamp = `2026-11-${day}T${String(9 + (i % 10)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}:00.000Z`;
    return {
      _id: `demo-case-${i + 1}`, analysis: 'demo-analysis', txId: `DEMO-TX-${String(i + 1).padStart(4, '0')}`,
      timestamp, sender, receiver, amount, riskScore: score,
      riskCategory: score >= 80 ? 'critical' : 'high', mlPercentile: 0.96 - (i % 9) * 0.035,
      status: statuses[i % statuses.length], notes: i === 0 ? 'Sample case for the demo; investigate the circular flow.' : '',
      evidence: [{ pattern, weight: 38 + (i % 5) * 7, text: [
        `${sender} received and forwarded funds within a short interval.`,
        'The transfer amount is unusual compared with this demo account’s history.',
      ] }],
      graph: [
        { from: sender, to: receiver, amount, flagged: true, focus: true },
        { from: receiver, to: `demo-${String(30700 + (i % 8)).padStart(5, '0')}`, amount: Math.round(amount * 0.88), flagged: true },
        { from: `demo-${String(30700 + (i % 8)).padStart(5, '0')}`, to: sender, amount: Math.round(amount * 0.71), flagged: false },
      ],
      history: [], ip: `198.51.100.${10 + (i % 30)}`, device: i % 2 ? 'Android' : 'iOS', channel: 'UPI',
    };
  });
}

const cases = buildCases();
const totalByDay = Array.from({ length: 28 }, (_, i) => 140 + ((i * 47 + 29) % 180));
const flaggedByDay = totalByDay.map((n, i) => (i % 4 === 0 ? 3 : i % 3 === 0 ? 2 : 1));

function savedCases() {
  try { return JSON.parse(localStorage.getItem('upi-demo-cases') || 'null') || cases; }
  catch { return cases; }
}
function saveCases(next) { localStorage.setItem('upi-demo-cases', JSON.stringify(next)); }

export function demoAnalysis() {
  const all = savedCases();
  const statusCounts = Object.fromEntries(statuses.map((s) => [s, all.filter((c) => c.status === s).length]));
  const patternsCount = Object.fromEntries(patterns.map((p) => [p, all.filter((c) => c.evidence.some((e) => e.pattern === p)).length]));
  return {
    _id: 'demo-analysis', name: 'Seeded sample · synthetic only', source: 'demo', createdAt: '2026-12-01T00:00:00.000Z',
    meta: { records: totalByDay.reduce((a, b) => a + b, 0), flagged: all.length, critical: all.filter((c) => c.riskCategory === 'critical').length,
      high: all.filter((c) => c.riskCategory === 'high').length, accounts: 31, accountsTotal: 420, days: totalByDay.length,
      start: '2026-11-01T00:00:00.000Z', duplicates: 4, rejected: 11, threshold: 70, runtime: 0.1 },
    volume: { total: totalByDay, flagged: flaggedByDay }, patterns: patternsCount, evaluation: null, crossValidation: null,
    quality: { failed_excluded: 6 }, warnings: [], statusCounts,
  };
}

export function demoRuns() {
  const analysis = demoAnalysis();
  return [{ _id: analysis._id, name: analysis.name, createdAt: analysis.createdAt, meta: analysis.meta }];
}

export function demoCases(analysisId, filters = {}) {
  const all = savedCases();
  const q = String(filters.q || '').toLowerCase();
  let rows = all.filter((c) => (!filters.category || c.riskCategory === filters.category)
    && (!filters.status || c.status === filters.status)
    && (!filters.pattern || c.evidence.some((e) => e.pattern === filters.pattern))
    && (!q || `${c.sender} ${c.receiver} ${c.txId}`.toLowerCase().includes(q)));
  rows.sort((a, b) => b.riskScore - a.riskScore);
  const page = Math.max(1, Number(filters.page) || 1), limit = Math.min(100, Math.max(1, Number(filters.limit) || 25));
  return { items: rows.slice((page - 1) * limit, page * limit), total: rows.length, page, limit, pages: Math.max(1, Math.ceil(rows.length / limit)) };
}

export function demoApiFallback(path, options = {}) {
  const method = options.method || 'GET';
  const clean = path.split('?')[0];
  const body = options.body ? JSON.parse(options.body) : {};
  if (clean === '/api/health') return { status: 'demo', mongo: 'offline', detection: 'offline', mode: 'seeded browser demo' };
  if (clean === '/api/analyses' && method === 'GET') return demoRuns();
  if (clean === '/api/analyses' && method === 'POST') return demoAnalysis();
  if (clean === '/api/analyses/demo-analysis' && method === 'GET') return demoAnalysis();
  const listMatch = clean.match(/^\/api\/analyses\/demo-analysis\/cases$/);
  if (listMatch) return demoCases('demo-analysis', Object.fromEntries(new URLSearchParams(path.split('?')[1] || '')));
  const oneMatch = clean.match(/^\/api\/cases\/(demo-case-\d+)$/);
  if (oneMatch) {
    const all = savedCases();
    const index = all.findIndex((c) => c._id === oneMatch[1]);
    if (index < 0) throw new Error('Sample case not found.');
    if (method === 'PATCH') {
      all[index] = { ...all[index], ...body };
      saveCases(all);
    }
    return all[index];
  }
  if (clean === '/api/analyses/demo-analysis' && method === 'DELETE') return { ok: true };
  throw new Error('This action needs the full analysis API. The seeded preview supports case filters, status, and notes.');
}

export const patternLabels = labels;
