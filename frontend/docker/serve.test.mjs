import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import test from "node:test"

const serveEntry = resolve("docker/serve.mjs")

async function writeGeneration(root, generation) {
  const clientDir = join(root, "client")
  const assetsDir = join(clientDir, "assets")
  const serverEntry = join(root, "server.mjs")

  await rm(assetsDir, { recursive: true, force: true })
  await mkdir(assetsDir, { recursive: true })
  await writeFile(
    join(assetsDir, `styles-${generation}.css`),
    `.${generation}{color:red}`
  )
  await writeFile(
    serverEntry,
    `export default { fetch() { return new Response('<!doctype html><html><head><link rel="stylesheet" href="/assets/styles-${generation}.css"></head><body></body></html>', { headers: { "content-type": "text/html; charset=utf-8" } }) } }\n`
  )

  return { clientDir, serverEntry }
}

async function startFixtureServer(root) {
  const paths = await writeGeneration(root, "a")
  const child = spawn(process.execPath, [serveEntry], {
    cwd: resolve("."),
    env: {
      ...process.env,
      NODE_ENV: "production",
      HOST: "127.0.0.1",
      PORT: "0",
      CLIENT_DIR: paths.clientDir,
      SERVER_ENTRY: paths.serverEntry,
    },
    stdio: ["ignore", "pipe", "pipe"],
  })

  const origin = await new Promise((resolveOrigin, reject) => {
    let stderr = ""
    child.stderr.setEncoding("utf8")
    child.stderr.on("data", (chunk) => (stderr += chunk))
    child.once("exit", (code) =>
      reject(new Error(`serve.mjs exited (${code}): ${stderr}`))
    )
    child.stdout.setEncoding("utf8")
    child.stdout.on("data", (chunk) => {
      const match = chunk.match(/listening on (http:\/\/127\.0\.0\.1:\d+)/)
      if (match) resolveOrigin(match[1])
    })
  })

  return { child, origin, ...paths }
}

async function stopFixtureServer(child) {
  if (child.exitCode !== null) return
  child.kill("SIGTERM")
  await new Promise((resolveExit) => child.once("exit", resolveExit))
}

test("SSR HTML is not cached with build asset references", async () => {
  const root = await mkdtemp(join(tmpdir(), "boardgame-serve-cache-"))
  const fixture = await startFixtureServer(root)
  try {
    const response = await fetch(`${fixture.origin}/`)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get("cache-control"), "no-cache")
  } finally {
    await stopFixtureServer(fixture.child)
    await rm(root, { recursive: true, force: true })
  }
})

test("an in-place build reloads the SSR entry before serving new HTML", async () => {
  const root = await mkdtemp(join(tmpdir(), "boardgame-serve-reload-"))
  const fixture = await startFixtureServer(root)
  try {
    const firstHtml = await (await fetch(`${fixture.origin}/`)).text()
    assert.match(firstHtml, /styles-a\.css/)

    // Ensure the filesystem version changes even on coarse timestamp filesystems.
    await new Promise((resolveWait) => setTimeout(resolveWait, 20))
    await writeGeneration(root, "b")

    const secondHtml = await (await fetch(`${fixture.origin}/`)).text()
    assert.match(secondHtml, /styles-b\.css/)
    assert.doesNotMatch(secondHtml, /styles-a\.css/)

    const stylesheetHref = secondHtml.match(/href="([^"]+\.css)"/)?.[1]
    assert.equal(stylesheetHref, "/assets/styles-b.css")
    const cssResponse = await fetch(`${fixture.origin}${stylesheetHref}`)
    assert.equal(cssResponse.status, 200)
    assert.match(cssResponse.headers.get("content-type"), /^text\/css/)
  } finally {
    await stopFixtureServer(fixture.child)
    await rm(root, { recursive: true, force: true })
  }
})
