---
name: runtime-verification-discipline
description: Never pass a runtime-data claim on non-observation; verify at artifact + wire level, and probe from a /tmp copy instead of editing server-test/
metadata:
  type: feedback
---

When asked to confirm that a **data correction actually reached the running server**, do not accept "the random deal never showed it, so assume it's fine." Non-observation is *inconclusive*, not a pass — make the probe fail loudly in that case.

**Why:** the team lead called this out explicitly during the card-305 re-verification (2026-07-30). A live server keeps its data in memory from JVM start, so a source fix or even a rebuilt `.class` on disk proves nothing about the instance currently serving traffic.

**How to apply** — two independent layers, both cheap:
1. **Artifact level (deterministic):** compile a throwaway probe against the *exact* classpath entry the live JVM uses (read it out of `ps -o command= -p <pid>`), and print the value. Pin the identity with a `shasum` of the `.class` taken before boot and again after the run, plus the fact that JVM start time postdates the file mtime.
2. **Wire level (end-to-end):** drive the real protocol and assert on what the server actually sends. Loop enough iterations to make a miss negligible (e.g. a 4-of-20 reveal per game → 60 games ≈ 1.5e-6 miss), and assert-not-null on the observation so an unlucky run fails rather than silently passes.

For the wire probe, **copy `server-test/` to `/tmp/` and add the probe there** — never add a scratch test to the real project (tester role does not author committed tests). Remember to rewrite the relative `srcDir '../server/src/main/proto'` to an absolute path in the copy, or the proto source set resolves to nothing.

Related: [[live-server-stop-requires-user]]
