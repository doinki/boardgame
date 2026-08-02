---
name: gameanvil-server-ownership
description: The long-running GameAnvil server (18200 TCP + 18300 WS, one process) belongs to the client developer for browser verification — the tester spawns one only for the duration of a test run
metadata:
  type: project
---

The GameAnvil server instance is a **shared, single-owner resource**: one `gradlew runMain` JVM serves both the TCP gateway (18200, used by `server-test`/GameHammer) and the WebSocket port (18300, used by the browser client). There is no way for the tester and the client developer to hold it independently.

**Why:** on 2026-07-30 a hand-off got tangled precisely because ownership straddled two agents — the client developer's browser-verification instance was still up and serving pre-fix card data while the tester needed a fresh one. The team lead's ruling: the client developer owns the long-lived instance and starts it when they need it; the tester must **not** leave an instance running for them, even as a convenience.

**How to apply:**
- Spawn a server only for the span of a test run, then tear it down and report the ports as free.
- Never leave a tester-spawned instance behind. If leaving one is genuinely necessary, say so explicitly and label it as tester-owned.
- After teardown, expect 18300 to be down; flag that in the report so the lead can route a restart to the client developer rather than assuming the backend is up.
- A restart always picks up whatever is in `server/build/` — a corrected data fix cannot silently regress once the classes are rebuilt.

Related: [[live-server-stop-requires-user]], [[runtime-verification-discipline]]
