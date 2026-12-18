import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/auth';
import { LoginForm } from './login-form';
import { LogoStamp } from '@/components/art';

export const metadata: Metadata = { title: 'Private inbox', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function Login() {
  if (await isAdmin()) redirect('/admin');
  const devHint = process.env.NODE_ENV !== 'production' && !process.env.ADMIN_PASSWORD_HASH;
  return (
    <div className="grid min-h-dvh place-items-center px-5 py-16">
      <div className="paper torn-bottom w-full max-w-sm p-8" style={{ ['--r' as string]: '-1deg' }}>
        <span className="tape t-mustard -top-3 left-1/2 -translate-x-1/2" />
        <LogoStamp />
        <h1 className="mt-4 text-4xl italic">The private inbox</h1>
        <p className="mt-2 text-ink/75">Just for the person who reads the letters.</p>
        <LoginForm />
        {devHint && (
          <p className="mt-6 rounded-md bg-cream p-3 text-sm text-ink/80">
            Local trial: the password is <code className="font-mono">dear-stranger-dev</code>. Set <code>ADMIN_PASSWORD_HASH</code> before going live.
          </p>
        )}
      </div>
    </div>
  );
}
