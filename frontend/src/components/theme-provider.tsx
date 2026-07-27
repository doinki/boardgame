import { ThemeProvider as NextThemesProvider } from "next-themes";

/** 다크 우선 테마 프로바이더 (next-themes). 라이트로 토글 가능하되 기본 다크. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
