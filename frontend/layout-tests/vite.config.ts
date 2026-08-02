/**
 * 레이아웃 회귀 스위트용 Vite 설정.
 *
 * 프로덕션 `vite.config.ts` 를 **그대로 상속**하고 딱 두 가지만 바꾼다:
 *  1) 모듈 해석에서 `src/net/gameanvil-client.ts` → `layout-tests/fixture-net.ts`
 *     (서버 없이 결정적 보드가 즉시 렌더된다. 프로덕션 소스는 무변경.)
 *  2) 포트/호스트를 하니스 전용으로 고정(클라 개발자 소유의 3000·3001 을 침범하지 않는다).
 *
 * 셸(`__root.tsx`)·라우트(`routes/games/splendor.tsx`)·`GameBoard` 는 프로덕션 그대로다.
 * 즉 이 스위트가 재는 높이 체인은 사용자가 보는 것과 동일하다.
 */
import { fileURLToPath } from "node:url";
import { defineConfig, mergeConfig, type ConfigEnv, type Plugin, type UserConfig } from "vite";
import baseConfig from "../vite.config";
import { applyRevert } from "./reverts";

const FIXTURE_NET = fileURLToPath(new URL("./fixture-net.ts", import.meta.url));
const REAL_NET_SUFFIX = "/src/net/gameanvil-client.ts";

/**
 * 가드 검증용 결함 주입 — `LAYOUT_REVERT` 가 있을 때만, **메모리 안에서만** 소스를 되돌린다.
 * 디스크의 프로덕션 파일은 절대 바뀌지 않는다(동시 편집 환경 안전장치).
 */
function layoutRevert(name: string): Plugin {
  return {
    name: "layout-revert",
    enforce: "pre",
    transform(code, id) {
      const file = id.split("?")[0];
      if (!/\.tsx?$/.test(file)) return null;
      const patched = applyRevert(name, file, code);
      return patched === null ? null : { code: patched, map: null };
    },
  };
}

/**
 * 실 커넥터 어댑터 모듈을 픽스처로 치환한다.
 *
 * `src/net/index.ts` 의 import 는 상대경로(`./gameanvil-client`)라 단순 alias 로는 잡히지
 * 않는다. 그래서 한 번 정상 해석한 뒤 **해석된 파일 경로**로 판정한다.
 */
function layoutFixtureNet(): Plugin {
  return {
    name: "layout-fixture-net",
    enforce: "pre",
    async resolveId(source, importer, options) {
      if (source === FIXTURE_NET) return null;
      const resolved = await this.resolve(source, importer, {
        ...options,
        skipSelf: true,
      });
      if (!resolved) return null;
      const id = resolved.id.split("?")[0].replace(/\\/g, "/");
      return id.endsWith(REAL_NET_SUFFIX) ? FIXTURE_NET : null;
    },
  };
}

/** 프로덕션 config 는 지금은 객체지만, 나중에 함수형으로 바뀌어도 그대로 동작하게 둔다. */
type BaseConfig = UserConfig | ((env: ConfigEnv) => UserConfig | Promise<UserConfig>);

export default defineConfig(async (env) => {
  const base = baseConfig as BaseConfig;
  const resolvedBase: UserConfig = typeof base === "function" ? await base(env) : base;

  const revert = process.env.LAYOUT_REVERT;
  if (revert) console.log(`\n⚠️  결함 주입 활성: LAYOUT_REVERT=${revert} (메모리 한정)\n`);

  const merged = mergeConfig(resolvedBase, {
    // 로컬 루프백만 — LAN 노출 없이, 다른 에이전트의 dev 서버와 포트가 겹치지 않게 한다.
    server: { host: "127.0.0.1", port: 3099, strictPort: true },
    preview: { host: "127.0.0.1", port: 3099, strictPort: true },
  } satisfies UserConfig);

  // ⚠️ `mergeConfig` 는 플러그인을 **뒤에** 붙인다. 그런데 TanStack devtools 플러그인도
  //    `enforce: "pre"` 라서, 그대로 두면 그쪽이 먼저 돌며 JSX 에 `data-tsd-source` 속성을
  //    주입해 버린다 → 결함 주입 패턴이 원문과 어긋나 매칭 0회가 된다(실제로 겪음).
  //    원문 그대로를 보려면 반드시 **맨 앞**에 꽂아야 한다.
  merged.plugins = [
    ...(revert ? [layoutRevert(revert)] : []),
    layoutFixtureNet(),
    ...(merged.plugins ?? []),
  ];
  return merged;
});
