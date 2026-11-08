import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { APP_CONFIG } from '@/lib/config';

export const metadata: Metadata = {
  title: `Terms · ${APP_CONFIG.brandName}`,
  description: `Terms for using ${APP_CONFIG.brandName}.`,
};

const sections = [
  {
    number: '01',
    title: 'Using FileFlow',
    text: 'You may use FileFlow to convert and work with files through the available tools. No account is required. You are responsible for making sure your use of the service follows the laws that apply to you.',
  },
  {
    number: '02',
    title: 'Your files and permissions',
    text: 'You keep responsibility for the files you provide. Only upload files you own or have permission to use. You must not use FileFlow to infringe someone else’s rights or process content unlawfully.',
  },
  {
    number: '03',
    title: 'Prohibited use',
    text: 'Do not upload malware or files intended to harm systems. Do not try to bypass file limits, exploit the service, disrupt access for others, or send abusive automated requests.',
  },
  {
    number: '04',
    title: 'Conversion results',
    text: 'Conversions can alter formatting, omit information, or fail. Review each result before using it, and keep a separate backup of anything important. FileFlow is not a file storage or backup service.',
  },
  {
    number: '05',
    title: 'Availability and temporary files',
    text: 'Features and supported formats may change, and uninterrupted access is not guaranteed. Server-generated files use temporary storage and a 30-minute retention setting; download your results promptly. See the Privacy page for details.',
  },
  {
    number: '06',
    title: 'Service limits and changes',
    text: 'FileFlow is provided as available. To the extent allowed by law, we do not guarantee that the service will always be available, error-free, or suitable for every purpose. These terms may be updated when the service changes. Your rights under applicable law are not limited by this notice.',
  },
  {
    number: '07',
    title: 'Questions',
    text: 'For questions about these terms or how a feature works, contact S. Tech Studio through Support.',
  },
];

export default function TermsPage() {
  return (
    <div className="privacy-page">
      <article className="privacy-simple">
        <Link href="/" className="privacy-back"><ArrowLeft size={14} /> Back to FileFlow</Link>
        <h1>Terms of use</h1>
        <p className="privacy-simple-intro">These terms explain the basic rules for using {APP_CONFIG.brandName}. Please read them before using the conversion tools.</p>

        <div className="privacy-simple-sections">
          {sections.map((section) => (
            <section key={section.number}>
              <span>{section.number}</span>
              <div><h2>{section.title}</h2><p>{section.text}</p></div>
            </section>
          ))}
        </div>

        <footer className="privacy-simple-footer">
          <p>Questions about these terms?</p>
          <a href="https://support.subhanh.com/">Contact Support <ArrowRight size={14} /></a>
        </footer>
      </article>
    </div>
  );
}
