import React from 'react';
import BrandLogo from '../brand/BrandLogo';
import AuthThemeToggle from './AuthThemeToggle';
import AuthShowcase from './AuthShowcase';

const MARKETING_URL = 'https://resolvemeq.net';

/**
 * Split auth screen: the form on the left, the product story on the right (lg and up).
 * Pattern from Linear, Stripe, and Clerk sign-in pages; tokens from the marketing site.
 */
const AuthLayout = ({ children }) => (
  <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
    <div className="flex min-h-screen flex-col px-6 py-6 sm:px-10">
      <header className="flex items-center justify-between">
        <a href={MARKETING_URL} className="inline-flex rounded-md" aria-label="ResolveMeQ home">
          <BrandLogo adaptive variant="lockup" className="h-8" markClassName="h-8 w-8" wordmarkClassName="text-xl" />
        </a>
        <AuthThemeToggle inline />
      </header>

      <main className="flex flex-1 items-center justify-center py-12">
        <div className="w-full min-w-0 max-w-[400px]">{children}</div>
      </main>

      <footer className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted">
        <span>© {new Date().getFullYear()} ResolveMeQ</span>
        <a className="hover:text-ink" href={`${MARKETING_URL}/privacy/`}>Privacy</a>
        <a className="hover:text-ink" href={`${MARKETING_URL}/terms/`}>Terms</a>
        <a className="hover:text-ink" href="mailto:info@resolvemeq.net">info@resolvemeq.net</a>
      </footer>
    </div>

    <aside className="hidden lg:block lg:sticky lg:top-0 lg:h-screen">
      <AuthShowcase />
    </aside>
  </div>
);

export default AuthLayout;
