# Continuation prompt (paste into any AI tool, with this repo attached)

Continue my project "Krikbuzz Live" from the existing code. Keep the stack, structure, UI style
(client/src/style.css tokens) and API contract. Read the code first, change only what is needed,
build one module at a time and explain each so I understand it. Reply in Gujarati (Roman script).

Deadline: 27 Dec 2026, 11:59 PM IST. Live link must stay up until 31 Jan 2027.
Stack: React 18 + Vite, plain CSS, Node + Express, ws, JWT + bcryptjs, MongoDB Atlas, Groq or Gemini.

## API contract (do not rename)
GET /api/health; POST /api/auth/signup {email,password,name}; POST /api/auth/login {email,password} -> {token,user}
GET /api/matches; GET /api/matches/:id/balls?since=<seq> -> {balls}
WS /ws?matchId=<id>&since=<seq> (type "ball", increasing seq)
POST /api/matches/:id/predictions {innings,over,bucket: "0-5"|"6-10"|"11+"}
GET /api/matches/:id/leaderboard; POST /api/matches/:id/chat {text}; POST /api/matches/:id/ask {question} -> {answer}
POST /api/matches/:id/simulate (admin only)

## Status
All mandatory features written. Next: live testing with MongoDB and Groq, 50-client check, fixes. See README.md.
