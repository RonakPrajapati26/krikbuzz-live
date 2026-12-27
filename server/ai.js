// Returns null on any failure, so the app keeps working without AI
export async function llm(system, user) {
  if (!process.env.GROQ_API_KEY) return null;
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST', signal: AbortSignal.timeout(5000),
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b', reasoning_effort: 'low',
        max_completion_tokens: 400, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] })
    });
    if (!res.ok) return null;
    return (await res.json()).choices[0].message.content?.trim() || null;
  } catch { return null; }
}
