export const bucketOf = r => r <= 5 ? '0-5' : r <= 10 ? '6-10' : '11+';
export const BUCKETS = ['0-5', '6-10', '11+'];
export const points = (guess, real) => {
  const gap = Math.abs(BUCKETS.indexOf(guess) - BUCKETS.indexOf(real));
  return gap === 0 ? 10 : gap === 1 ? 3 : 0;
};
export function limiter(max = 5, ms = 10000) {
  const hits = new Map();
  return (id, now = Date.now()) => {
    const list = (hits.get(id) || []).filter(t => now - t < ms);
    const ok = list.length < max;
    if (ok) list.push(now);
    hits.set(id, list);
    return ok;
  };
}
// Every number is computed here from stored balls
export function factsOf(balls) {
  const last = balls.at(-1);
  if (!last) return null;
  const batting = {}, bowling = {};
  for (const b of balls.filter(x => x.innings === last.innings)) {
    batting[b.batter] = (batting[b.batter] || 0) + (b.extra ? 0 : b.runs);
    bowling[b.bowler] = (bowling[b.bowler] || 0) + (b.wicket ? 1 : 0);
  }
  return { innings: last.innings, ...last.score, batting, bowling };
}
const best = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0];
export function directAnswer(q, f) {
  if (/top scorer|most runs/i.test(q)) { const [n, v] = best(f.batting); return `${n} is the top scorer this innings with ${v} runs.`; }
  if (/most wickets|best bowler/i.test(q)) { const [n, v] = best(f.bowling); return v ? `${n} has the most wickets this innings: ${v}.` : 'No wickets yet this innings.'; }
  if (/run ?rate/i.test(q)) return `The run rate is ${f.runRate}.`;
  if (/^(what('s| is) the )?score\??$|current score/i.test(q.trim())) return `The score is ${f.runs}/${f.wickets} after ${f.overs} overs.`;
  return null;
}
export const numbersGrounded = (text, data) => {
  const known = new Set(JSON.stringify(data).match(/\d+(\.\d+)?/g));
  return (text.match(/\d+(\.\d+)?/g) || []).every(n => known.has(n));
};
