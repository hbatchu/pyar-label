import { Logo } from '@/components/layout/logo';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="paper-grain min-h-screen">
      <div className="container flex min-h-screen flex-col items-center justify-center py-12">
        <Logo variant="hero" />
        <div className="mt-8 w-full max-w-md border border-ivory-300 bg-ivory-50 p-8 shadow-soft">{children}</div>
      </div>
    </main>
  );
}
