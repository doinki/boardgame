import { HeadContent, Scripts, createRootRoute } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { TanStackDevtools } from "@tanstack/react-devtools";

import appCss from "../styles.css?url";
import { ThemeProvider } from "@/components/theme-provider";
import { SessionProvider } from "@/net/session-context";
import { Toaster } from "@/components/ui/sonner";
import { SiteHeader } from "@/components/platform/site-header";
import { MockBanner } from "@/components/platform/mock-banner";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      {
        name: "description",
        content: "GameAnvil 기반 멀티플레이 웹 보드게임 플랫폼 — 스플렌더",
      },
      { title: "보드게임 플랫폼 · 스플렌더" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  notFoundComponent: () => (
    <main className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-gilt text-5xl font-semibold">404</h1>
      <p className="text-muted-foreground">요청하신 페이지를 찾을 수 없습니다.</p>
    </main>
  ),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="dark" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <ThemeProvider>
          <SessionProvider>
            <div className="flex min-h-svh flex-col">
              <MockBanner />
              <SiteHeader />
              <div className="flex flex-1 flex-col">{children}</div>
            </div>
            <Toaster richColors position="top-center" />
          </SessionProvider>
        </ThemeProvider>
        <TanStackDevtools
          config={{ position: "bottom-right" }}
          plugins={[
            {
              name: "Tanstack Router",
              render: <TanStackRouterDevtoolsPanel />,
            },
          ]}
        />
        <Scripts />
      </body>
    </html>
  );
}
