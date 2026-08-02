import { access } from "node:fs/promises"
import { execFile } from "node:child_process"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"

const execFileAsync = promisify(execFile)

const archive = fileURLToPath(
  new URL("../vendor/gameanvil-connector-typescript.zip", import.meta.url)
)
const vendorDirectory = fileURLToPath(
  new URL("../vendor/gameanvil-connector", import.meta.url)
)
const requiredFiles = [
  new URL(
    "../vendor/gameanvil-connector/gameanvil-connector-typescript/dist/esm/index.js",
    import.meta.url
  ),
  new URL(
    "../vendor/gameanvil-connector/gameanvil-connector-typescript/dist/types/index.d.ts",
    import.meta.url
  ),
]

async function connectorIsReady() {
  try {
    await Promise.all(requiredFiles.map((file) => access(file)))
    return true
  } catch {
    return false
  }
}

async function main() {
  if (await connectorIsReady()) return

  try {
    await execFileAsync("unzip", ["-oq", archive, "-d", vendorDirectory])
  } catch (error) {
    if (error?.code === "ENOENT") {
      throw new Error(
        "The 'unzip' command is required to prepare the vendored GameAnvil connector.",
        { cause: error }
      )
    }
    throw error
  }

  if (!(await connectorIsReady())) {
    throw new Error(
      `GameAnvil connector archive did not contain the required build artifacts: ${archive}`
    )
  }
  console.log("[vendor] Extracted the GameAnvil connector build artifacts.")
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
