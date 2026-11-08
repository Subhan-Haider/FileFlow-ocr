import Link from 'next/link';
import { FileCheck2 } from 'lucide-react';
import { APP_CONFIG } from '@/lib/config';

export function Navbar() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="brand-lockup" aria-label={`${APP_CONFIG.brandName} home`}>
          <span className="brand-mark"><FileCheck2 size={19} strokeWidth={2.2} /></span>
          <span className="brand-name">{APP_CONFIG.brandName}<small>FILE WORKSPACE</small></span>
        </Link>
      </div>
    </header>
  );
}
