import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['pdfkit'],
  outputFileTracingIncludes: {
    '/api/pdf': [
      './node_modules/pdfkit/js/standard-fonts/**/*',
      './node_modules/dejavu-fonts-ttf/ttf/DejaVuSerif.ttf',
      './node_modules/dejavu-fonts-ttf/ttf/DejaVuSerif-Bold.ttf',
      './node_modules/dejavu-fonts-ttf/ttf/DejaVuSerif-Italic.ttf',
      './node_modules/dejavu-fonts-ttf/ttf/DejaVuSans.ttf',
      './node_modules/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf',
    ],
  },
};

export default nextConfig;
