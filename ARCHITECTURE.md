# Architecture
```mermaid
flowchart LR
  UI[React client] -- REST --> API[Express]
  UI <-- WebSocket --> API
  SIM[Ball simulator] --> API
  API --> DB[(MongoDB)]
  API --> LLM[Groq]
```
## Data model
User(email unique, name, hash, role), Ball(seq unique, over, score, state), Prediction(unique user+match+innings+over), Chat.

## Key points
- Reconnect: client sends last seq; server replays missed balls synchronously before adding it to live fan-out.
- No invented stats: numbers are computed from stored balls; AI text with unknown numbers is rejected. Names in AI text are not verified.

## Trade-offs
- One server instance; history kept 2 days (2000 balls replayable).
- AI commentary is capped at 600 calls a day; provider limits may be lower, then template lines show.
- At 100,000 fans, WebSocket fan-out on one process breaks first. Next step: Redis pub/sub, several instances, one separate simulator.
