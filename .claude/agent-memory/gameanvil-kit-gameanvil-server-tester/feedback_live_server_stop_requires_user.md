---
name: live-server-stop-requires-user
description: Stopping the live GameAnvil server can be blocked by the permission classifier — surface it to the user rather than working around it; they prefer to stop it themselves
metadata:
  type: feedback
---

Terminating the running GameAnvil server (`kill -TERM <pid>` on the `gradlew runMain` JVM) may be **refused by the permission classifier**. When that happens, stop and ask instead of hunting for a workaround.

**Why:** on 2026-07-30 the stale instance had to go before a fresh-server re-verification could run. `kill <pid>` was denied twice. Offered the choice, the user picked *"직접 정지하시겠다"* — they stopped it themselves. The server is often shared with other agents (the frontend dev server on 3001 talks to the WebSocket port), so who takes it down is genuinely the user's call, not an incidental detail.

**How to apply:** when a teardown or restart is blocked, use `AskUserQuestion` with concrete options (grant the permission / user stops it / skip the integration run and report artifact-level only). Then poll for release with a backgrounded `until ! lsof -nP -iTCP:<port> -sTCP:LISTEN; do sleep 2; done` rather than re-asking. Note that a server I launch myself is mine to clean up at the end, and cleaning it up leaves any teammate depending on that backend without one — say so in the report.

**Do not route around a block with a sibling command.** `pkill -f <pattern>` happens to pass where `kill <pid>` is refused. Reporting that asymmetry as an observation is useful; *using* it to accomplish a denied action is the exact pattern to avoid. Only reach for the allowed variant when the target is something I started myself and teardown is already sanctioned. Permission rules are the **user's** to change — the team lead will relay a request but will not edit settings on an agent's behalf (stated 2026-07-30).

Related: [[runtime-verification-discipline]], [[gameanvil-server-ownership]]
