import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: path.resolve(__dirname),
  reactStrictMode: false,
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      'react-router-dom': path.resolve(__dirname, 'src/lib/router-compat.jsx'),
    };
    // Per-site SEO files (src/seo/<site>/*.txt|*.xml) are imported as plain strings.
    config.module.rules.push({
      test: /\.(txt|xml)$/i,
      include: path.resolve(__dirname, 'src/seo'),
      type: 'asset/source',
    });
    return config;
  },
};

export default nextConfig;
