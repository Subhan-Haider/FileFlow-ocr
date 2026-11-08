import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

interface LegalPageProps {
  title: string;
  intro: string;
  sections: { heading: string; body: string }[];
}

export function LegalPage({ title, intro, sections }: LegalPageProps) {
  return (
    <article className="legal-page">
      <Link href="/" className="legal-back"><ArrowLeft size={15} /> Back to FileFlow</Link>
      <p className="legal-eyebrow">FILEFLOW · POLICIES</p>
      <h1>{title}</h1>
      <p className="legal-intro">{intro}</p>
      <div className="legal-sections">
        {sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            <p>{section.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
