import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

function useLiveBalls() {
  const [balls, setBalls] = useState([]);
  const [online, setOnline] = useState(false);
  useEffect(() => {
    let ws, timer, last = 0, stopped = false;
    const connect = () => {
      const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
      ws = new WebSocket(`${protocol}://${location.host}/ws?matchId=demo&since=${last}`);
      ws.onopen = () => setOnline(true);
      ws.onmessage = e => {
        const b = JSON.parse(e.data);
        if (b.type !== 'ball' || b.seq <= last) return;
        last = b.seq;
        setBalls(list => [b, ...list].slice(0, 60));
      };
      ws.onclose = () => { setOnline(false); if (!stopped) timer = setTimeout(connect, 1500); };
    };
    connect();
    return () => { stopped = true; clearTimeout(timer); ws.close(); };
  }, []);
  return { balls, online };
}

const mark = b => b.wicket ? 'W' : b.extra ? 'Wd' : b.runs;
const tone = b => b.wicket ? 'out' : b.runs >= 4 ? 'big' : '';

function App() {
  const { balls, online } = useLiveBalls();
  const now = balls[0];
  return (
    <main>
      <header>
        <h1>Krikbuzz Live</h1>
        <p className={online ? 'status on' : 'status'} role="status">{online ? 'Live' : 'Reconnecting'}</p>
      </header>
      {!now ? <p className="board">Waiting for the next ball…</p> : <>
        <section className="board" aria-label="Scoreboard">
          <h2>India v Australia, innings {now.innings}</h2>
          <p className="score">{now.score.runs}/{now.score.wickets}</p>
          <p>{now.score.overs} overs, run rate {now.score.runRate}</p>
          <ol className="recent" aria-label="Last six deliveries, oldest first">
            {balls.slice(0, 6).reverse().map(b => <li key={b.seq} className={tone(b)}>{mark(b)}</li>)}
          </ol>
        </section>
        <ul className="feed" aria-label="Ball by ball">
          {balls.map(b => <li key={b.seq}><b className={tone(b)}>{mark(b)}</b>
            <span>{b.over - 1}.{b.ball}</span><p>{b.commentary}</p></li>)}
        </ul>
      </>}
    </main>
  );
}
createRoot(document.getElementById('root')).render(<App />);
