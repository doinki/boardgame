/**
 * Splendor 프로토콜 codegen — GameAnvil 커넥터 호환 포맷 생성.
 *
 * 커넥터는 자체 protoc 파이프라인(pbjs static-module + insertCode 로 FileDescriptor/
 * MessageDescriptor/index 주입 + pbts)으로 만든 메시지를 registerProtocol/setMessageCallback/
 * sendUser 에 사용한다. 따라서 우리 proto 도 동일 파이프라인으로 생성해야 등록·디스패치가 맞는다.
 *
 * SSOT: server/src/main/proto/protocol.proto (선언순 = msgId index, append-only).
 * 출력: src/net/protocol/splendor.{js,d.ts}
 * 실행: pnpm gen:proto  (cwd=frontend, node_modules/.bin 이 PATH 에 있음)
 */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const FRONTEND = resolve(here, "..");
const PROTO = resolve(FRONTEND, "../server/src/main/proto/protocol.proto");
const OUT_JS_REL = "src/net/protocol/splendor.js"; // insertCode 는 cwd 기준 상대경로 사용
const OUT_JS = resolve(FRONTEND, OUT_JS_REL);
const OUT_DTS = resolve(FRONTEND, "src/net/protocol/splendor.d.ts");
const INSERT_CODE = resolve(
  FRONTEND,
  "vendor/gameanvil-connector/gameanvil-connector-typescript/bin/insertCode.js",
);
const PROTO_FILE_NAME = "protocol.proto"; // FileDescriptor.fileName = 서버 proto 파일명과 일치

const content = readFileSync(PROTO, "utf8");
const pkgLine = content.split(/\r?\n/).find((l) => l.includes("package "));
if (!pkgLine) throw new Error("package 선언을 proto 에서 찾을 수 없습니다.");
const packageName = pkgLine.replace("package ", "").replace(";", "").trim();

const run = (cmd) => execSync(cmd, { stdio: "inherit", cwd: FRONTEND });

// 1) pbjs static-module (커넥터와 동일 플래그)
run(
  `pbjs --force-message --no-verify --no-convert --no-delimited -t static-module --wrap es6 --out ${OUT_JS} ${PROTO}`,
);
// 2) 커넥터 insertCode: FileDescriptor/MessageDescriptor/index/descriptor 주입
run(`node ${INSERT_CODE} ${OUT_JS_REL} ${PROTO_FILE_NAME} ${packageName}`);
// 3) 타입 정의
run(`pbts --no-comments --out ${OUT_DTS} ${OUT_JS}`);

console.log(`gen-proto done: package=${packageName}, file=${PROTO_FILE_NAME}`);
