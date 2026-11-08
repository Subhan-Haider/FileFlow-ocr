/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: [
      'sharp',
      'pdf-parse',
      'pdfkit',
      'tesseract.js',
      'mammoth',
      'docx',
      'xlsx',
      'adm-zip',
      'tar-stream',
    ],
  },
  async redirects() {
    return [
      {
        source: '/workspace',
        destination: '/convert',
        permanent: false,
      },
      {
        source: '/about',
        destination: '/privacy',
        permanent: false,
      },
      {
        source: '/system-status',
        destination: '/',
        permanent: false,
      },
    ];
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        child_process: false,
        stream: false,
        crypto: false,
        os: false,
        net: false,
        tls: false,
        dns: false,
        constants: false,
        sharp: false,
        'pdf-parse': false,
        pdfkit: false,
        'tesseract.js': false,
      };
    }
    return config;
  },
};

export default nextConfig;
