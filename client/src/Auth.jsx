import React, { useEffect, useState } from 'react';

const read = () => { try { return JSON.parse(localStorage.getItem('session')); } catch { return null; } };

export default function Auth({ onChange }) {
  const [session, setSession] = useState(read);
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => onChange(session), [session]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const res = await fetch(`/api/auth/${signup ? 'signup' : 'login'}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(e.target)))
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      localStorage.setItem('session', JSON.stringify(data));
      setSession(data);
    } catch (err) { setError(err.message); }
    setBusy(false);
  }

  if (session) return (
    <p className="who">Signed in as {session.user.name}
      <button onClick={() => { localStorage.removeItem('session'); setSession(null); }}>Log out</button></p>
  );
  return (
    <form className="auth" onSubmit={submit}>
      {signup && <label>Name<input name="name" required autoComplete="name" /></label>}
      <label>Email<input name="email" type="email" required autoComplete="email" /></label>
      <label>Password<input name="password" type="password" minLength="6" required
        autoComplete={signup ? 'new-password' : 'current-password'} /></label>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Please wait' : signup ? 'Sign up' : 'Log in'}</button>
      <button type="button" className="link" onClick={() => { setSignup(!signup); setError(''); }}>
        {signup ? 'I already have an account' : 'Create an account'}</button>
    </form>
  );
}
