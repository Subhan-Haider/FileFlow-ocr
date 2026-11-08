import type { Metadata } from 'next';
import './globals.css';
import { Footer } from '@/components/Footer';
import { APP_CONFIG } from '@/lib/config';

export const metadata: Metadata = {
  title: `${APP_CONFIG.brandName} - Your file workspace`,
  description: `Convert, extract, and organize your files in one private workspace. No account needed.`,
  keywords: [
    'file converter',
    'file toolkit',
    'text extractor',
    'zip explorer',
    'batch conversion',
    'file inspector',
    'json formatter',
    'text diff',
    'local file converter',
  ],
  icons: {
    icon: '/icon.png',
    apple: '/apple-icon.png',
  },
  other: {
    'msvalidate.01': '6EB0377EFA86914729CD8CA0B46DE346',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col antialiased selection:bg-brand-500 selection:text-white">
        <main className="flex-1 flex flex-col">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
