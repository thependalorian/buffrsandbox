'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { copy } from '../../../../lib/copy';

const MARKETING_URL = process.env.NEXT_PUBLIC_MARKETING_URL ?? 'https://buffrsandbox.com';

export function HqNav() {
  const pathname = usePathname();
  const t = copy.hackathon.nav;
  const isEvents = pathname === '/hackathons';
  const isCreate = pathname === '/hackathons/create';

  return (
    <div className="hq-topbar">
      <span className="hq-topbar-brand">Buffr HQ</span>
      <nav className="hq-topbar-links" aria-label="Buffr HQ">
        <Link href="/hackathons" className="hq-topbar-back" aria-current={isEvents ? 'page' : undefined}>
          {t.events}
        </Link>
        <Link href="/hackathons/create" className="hq-topbar-back" aria-current={isCreate ? 'page' : undefined}>
          {t.hostAnEvent}
        </Link>
        <a href={`${MARKETING_URL}/hackathons`} className="hq-topbar-back">
          {t.aboutHq}
        </a>
        <Link href="/" className="hq-topbar-back">
          {t.switchToSandbox}
        </Link>
      </nav>
    </div>
  );
}
