import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { APP_CONFIG } from '@/lib/config';

export const metadata: Metadata = {
  title: `Privacy · ${APP_CONFIG.brandName}`,
  description: `How ${APP_CONFIG.brandName} handles your files.`,
};

const sections = [
  {
    number: '01',
    title: 'Local processing',
    text: 'Some tools process files in your browser. When a conversion is handled locally, the file contents stay on your device for that conversion. The converter will indicate when a file needs to be sent to the server.',
  },
  {
    number: '02',
    title: 'Server processing',
    text: 'Some formats need server processing. If you choose one of these conversions, the file and the format you selected are sent to FileFlow so the requested result can be created and returned to you.',
  },
  {
    number: '03',
    title: 'Temporary storage and retention',
    text: 'Server-generated files are placed in temporary storage with a 30-minute retention setting. Cleanup runs as part of service operations, so removal may not happen at the exact 30-minute mark. Download your result promptly and keep your own copy.',
  },
  {
    number: '04',
    title: 'Information about your visit',
    text: 'FileFlow does not ask you to create an account or provide an email to convert a file. The hosting environment may process technical request information, such as an IP address, browser details, or request time, to operate and protect the website. Host log handling depends on the hosting configuration.',
  },
  {
    number: '05',
    title: 'Security and file limits',
    text: 'Uploads are checked against supported file types and safety limits. Archive tools also apply limits to reduce unsafe extraction. These checks lower risk but cannot guarantee that every file or result is safe or error-free.',
  },
  {
    number: '06',
    title: 'Your choices and questions',
    text: 'You can choose not to upload a file, or use a browser-based option when one is available. For questions about privacy or a conversion, contact S. Tech Studio through Support. Please do not include sensitive file contents in your message.',
  },
];

export default function PrivacyPage() {
  return (
    <div className="privacy-page">
      <article className="privacy-simple">
        <Link href="/" className="privacy-back"><ArrowLeft size={14} /> Back to FileFlow</Link>
        <h1>Privacy policy</h1>
        <p className="privacy-simple-intro">This notice explains what happens when you use {APP_CONFIG.brandName}, what temporary data is involved, and how to ask us a question.</p>

        <div className="privacy-simple-sections">
          {sections.map((section) => (
            <section key={section.number}>
              <span>{section.number}</span>
              <div><h2>{section.title}</h2><p>{section.text}</p></div>
            </section>
          ))}
        </div>

        <footer className="privacy-simple-footer">
          <p>Questions about a file or conversion?</p>
          <a href="https://support.subhanh.com/">Contact Support <ArrowRight size={14} /></a>
        </footer>
      </article>
    </div>
  );
}
