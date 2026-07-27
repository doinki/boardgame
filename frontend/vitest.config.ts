/**
 * Vitest 설정 (프로덕션 `vite.config.ts` 와 분리).
 *
 * 프로덕션 config 는 TanStack Start(SSR) 플러그인을 사용해 라우트/서버 엔트리를
 * 변형하므로, 단위/컴포넌트 테스트에는 부적합하다. 여기서는 React 변환 + `@` alias +
 * jsdom 환경만 최소 구성한다. (Vitest 는 `vitest.config.ts` 가 있으면 이 파일을 우선한다.)
 */
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import viteReact from "@vitejs/plugin-react";

// 프로덕션 vite.config.ts / tsconfig 의 alias 를 그대로 미러링한다.
// - "@"  → src
// - "gameanvil-connector" → 벤더링한 커넥터(dist/esm). net/index.ts → gameanvil-client.ts 가
//   이 스펙파일러를 참조하므로(실행은 안 되어도) 모듈 그래프 resolve 를 위해 필요하다.
export default defineConfig({
  plugins: [viteReact()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "gameanvil-connector": fileURLToPath(
        new URL(
          "./vendor/gameanvil-connector/gameanvil-connector-typescript/dist/esm/index.js",
          import.meta.url,
        ),
      ),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    clearMocks: true,
    css: false,
  },
});
