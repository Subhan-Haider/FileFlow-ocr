'use client';

import { useRouter } from 'next/navigation';
import { FileUploader } from '@/components/FileUploader';
import { setPendingFiles } from '@/lib/file-transfer';

export default function HomePage() {
  const router = useRouter();

  const handleFilesSelected = (files: File[]) => {
    setPendingFiles(files);
    router.push('/convert');
  };

  return (
    <div className="workspace-home">
      <section className="home-hero" aria-labelledby="home-title">
        <h1 id="home-title">Files, <span>in flow.</span></h1>
        <p className="hero-copy">Convert and organize your files in one simple workspace.</p>

        <div className="upload-panel">
          <FileUploader onFilesSelected={handleFilesSelected} compact />
        </div>

        <section className="workflow" aria-label="How it works">
          <span className="workflow-caption">THREE SIMPLE STEPS</span>
          <div className="workflow-steps">
            <div className="workflow-step"><span className="step-number">01</span><span>Upload a file</span></div>
            <span className="step-connector" aria-hidden="true" />
            <div className="workflow-step"><span className="step-number">02</span><span>Choose a format</span></div>
            <span className="step-connector" aria-hidden="true" />
            <div className="workflow-step"><span className="step-number">03</span><span>Download</span></div>
          </div>
        </section>

        <section className="formats-strip" aria-label="Supported formats">
          <span className="formats-caption">SUPPORTED FORMATS</span>
          <div className="format-chips">
            {['PDF', 'DOCX', 'XLSX', 'CSV', 'JPG', 'PNG', 'JSON', 'ZIP', 'MD'].map((format) => (
              <span className="format-chip" key={format}>{format}</span>
            ))}
          </div>
        </section>
      </section>
    </div>
  );
}
