import React, { useEffect, useState } from 'react';
const api = '/api/matches/demo';

export default function Panels({ session, chat, seq }) {
  const [open, setOpen] = useState(null);
  const [board, setBoard] = useState([]);
  const [note, setNote] = useState('');
  const [answer, setAnswer] = useState('');

  useEffect(() => {
    fetch(`${api}/predictions/open`).then(r => r.json()).then(setOpen).catch(() => {});
    fetch(`${api}/leaderboard`).then(r => r.json()).then(d => setBoard(d.leaderboard || [])).catch(() => {});
  }, [seq]);

  async function post(path, body) {
    try {
      const res = await fetch(`${api}/${path}`, { method: 'POST', body: JSON.stringify(body),
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.token}` } });
      const data = await res.json();
      setNote(data.error || '');
      return res.ok ? data : null;
    } catch { setNote('Network problem, try again'); return null; }
  }
  const submit = (path, field, done) => async e => {
    e.preventDefault();
    const form = e.target;
    const data = await post(path, { [field]: new FormData(form).get(field) });
    if (data) { form.reset(); done?.(data); }
  };

  return (<>
    <p role="alert">{note}</p>
    <section className="panel"><h2>Predict over {open?.over}</h2>
      {session ? <div className="row">{['0-5', '6-10', '11+'].map(b =>
        <button key={b} onClick={async () => (await post('predictions', { ...open, bucket: b })) && setNote(`Saved: ${b} runs`)}>{b}</button>)}</div>
        : <p>Log in to predict and chat.</p>}
    </section>
    <section className="panel"><h2>Leaderboard</h2>
      {board.length ? <ol>{board.map(r => <li key={r.userId}>{r.name}: {r.points}</li>)}</ol> : <p>No points yet.</p>}
    </section>
    <section className="panel"><h2>Ask the match</h2>
      <form className="row" onSubmit={submit('ask', 'question', d => setAnswer(d.answer))}>
        <input name="question" aria-label="Question" placeholder="Who is the top scorer?" required /><button>Ask</button></form>
      <p aria-live="polite">{answer}</p>
    </section>
    <section className="panel"><h2>Fan chat</h2>
      <ul className="chat">{chat.length ? chat.map(m => <li key={m._id}><b>{m.name}</b> {m.text}</li>) : <li>No messages yet.</li>}</ul>
      {session && <form className="row" onSubmit={submit('chat', 'text')}>
        <input name="text" aria-label="Message" maxLength="200" required /><button>Send</button></form>}
    </section>
  </>);
}
