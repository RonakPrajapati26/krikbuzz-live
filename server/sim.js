const batters = ['Rohit','Gill','Kohli','Iyer','Rahul','Pandya','Jadeja','Axar','Kuldeep','Bumrah','Siraj'];
const bowlers = ['Starc','Cummins','Hazlewood','Zampa','Maxwell'];
export const balls = [];
let seq = Math.floor(Date.now() / 1000);       // keeps increasing after a restart
let innings = 0, s;

function newInnings() {
  innings++;
  s = { runs: 0, wickets: 0, legal: 0, striker: 0, other: 1, next: 2 };
}
newInnings();

// After a restart, continue the match from the saved balls
export function resume(saved) {
  const last = saved.at(-1);
  if (!last) return;
  balls.push(...saved);
  seq = Math.max(seq, last.seq);
  innings = last.innings;
  s = { ...last.state };
}

export function nextBall() {
  if (s.legal === 120 || s.wickets === 10) newInnings();
  const over = Math.floor(s.legal / 6) + 1, ball = (s.legal % 6) + 1;
  const batter = batters[s.striker], bowler = bowlers[(over - 1) % bowlers.length];
  const r = Math.random();
  const extra = r < 0.04 ? 'wide' : null;
  const wicket = !extra && r > 0.95;
  const runs = extra ? 1 : wicket ? 0 : [0,0,0,1,1,1,1,2,4,6][Math.floor(Math.random() * 10)];
  s.runs += runs;
  if (!extra) s.legal++;
  if (wicket) { s.wickets++; s.striker = s.next++; }
  else if (!extra && runs % 2) [s.striker, s.other] = [s.other, s.striker];
  if (!extra && s.legal % 6 === 0) [s.striker, s.other] = [s.other, s.striker];

  const event = {
    type: 'ball', seq: ++seq, matchId: 'demo', innings, over, ball,
    batter, bowler, runs, extra, wicket, legal: !extra,
    score: {
      runs: s.runs, wickets: s.wickets,
      overs: `${Math.floor(s.legal / 6)}.${s.legal % 6}`,
      runRate: s.legal ? +(s.runs * 6 / s.legal).toFixed(2) : 0
    },
    // Template line; the AI line will replace it later without blocking the feed
    state: { ...s },
    commentary: `${bowler} to ${batter}, ${wicket ? 'OUT!' : extra ? 'wide' : runs + (runs === 1 ? ' run' : ' runs')}`
  };
  balls.push(event);
  if (balls.length > 2000) balls.shift();
  return event;
}
