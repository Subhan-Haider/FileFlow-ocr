import Link from 'next/link';
import Image from 'next/image';
import logo from '../../logo.png';
import { APP_CONFIG } from '@/lib/config';

export function Navbar() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="brand-lockup" aria-label={`${APP_CONFIG.brandName} home`}>
          <Image src={logo} alt="" width={40} height={40} className="brand-logo" priority />
          <span className="brand-name">{APP_CONFIG.brandName}<small>FILE WORKSPACE</small></span>
        </Link>
      </div>
    </header>
  );
}
