import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// 벤더링한 GameAnvil TypeScript 커넥터(dist/esm) 를 alias 로 참조.
// npm(file:) 의존 대신 alias 를 써서 로컬 패키지 재링크 churn 을 피한다.
const gameanvilConnector = fileURLToPath(
  new URL(
    "./vendor/gameanvil-connector/gameanvil-connector-typescript/dist/esm/index.js",
    import.meta.url,
  ),
);

const config = defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: { "gameanvil-connector": gameanvilConnector },
  },
  // host: true → 0.0.0.0 바인딩(같은 네트워크의 다른 기기에서 접근 가능).
  server: { host: true, port: 3000 },
  preview: { host: true, port: 3000 },
  plugins: [
    devtools(),
    tailwindcss(),
    tanstackStart({
      spa: {
        enabled: true,
        // nginx가 루트와 모든 client-side route의 fallback으로 바로 사용할 파일.
        // TanStack Start는 SPA shell outputPath에 `.html`을 붙인다.
        prerender: { outputPath: "/index" },
      },
    }),
    viteReact(),
  ],
});

export default config;
