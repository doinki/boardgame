import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const clientDir = resolve("dist/client");
const indexPath = resolve(clientDir, "index.html");
const html = (await readFile(indexPath, "utf8")).replaceAll("\0", "");

const assetPaths = [
  ...new Set(
    [...html.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g)].map((match) => match[1]),
  ),
];

if (!assetPaths.some((assetPath) => assetPath.endsWith(".css"))) {
  throw new Error(`${indexPath}에 초기 stylesheet가 없습니다.`);
}

const missing = [];
for (const assetPath of assetPaths) {
  const filePath = resolve(clientDir, `.${assetPath}`);
  try {
    await access(filePath);
  } catch {
    missing.push(assetPath);
  }
}

if (missing.length > 0) {
  throw new Error(`index.html이 존재하지 않는 빌드 파일을 참조합니다:\n${missing.join("\n")}`);
}

console.log(`[build] index.html 정적 에셋 ${assetPaths.length}개 무결성 확인 완료`);
