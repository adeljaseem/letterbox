'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-2">
      <Link href="/admin" className="chip" aria-current={path === '/admin' || path.startsWith('/admin/letters') ? 'page' : undefined}>
        Inbox
      </Link>
    </nav>
  );
}
