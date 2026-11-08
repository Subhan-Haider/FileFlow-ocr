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
    <div className="landing-workspace">
      <section className="landing-hero">
        <h1>Convert Files Workspace</h1>
        <p>Upload files, choose a format, and download your converted results.</p>
        <div className="landing-upload-panel">
          <FileUploader onFilesSelected={handleFilesSelected} />
        </div>
      </section>
    </div>
  );
}
