import type { Metadata } from 'next'
import './globals.css'
import { ToastProvider } from '@/components/toast'
import { AuthProvider } from '@/lib/auth-context'

export const metadata: Metadata = {
  title: 'Smart PDF Workspace',
  description: 'Ask questions across your PDF documents with AI.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        {/*
          Cloudflare (in front of this site) injects a hidden
          <a href=".../cdn-cgi/content?id=..."> as the FIRST child of <body>
          in the HTML it serves to real browsers (verified by capturing the
          browser response; curl does not receive it). React hydration then
          claims that anchor as our skip-link and fails with #425/#418/#423
          on every page, even though the locally built HTML is clean.
          This inline script is the first node we render, so the parser runs
          it immediately after the injected anchor and before any React
          bundle loads — removing that one edge-injected node restores the
          exact child sequence hydration expects. Scoped to that href only.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              '(function(){var b=document.body;if(!b)return;var a=b.querySelector(\':scope > a[href*="/cdn-cgi/content"]\');if(a)a.remove();})();',
          }}
        />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
        >
          Skip to main content
        </a>
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
