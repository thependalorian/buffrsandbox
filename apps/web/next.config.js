const path = require("path");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@buffrsandbox/ui"],
  images: {
    unoptimized: true,
  },
  // Stray lockfiles in parent directories (outside this monorepo) make Next
  // misdetect the workspace root, which breaks `next build`'s page-data
  // collection step (PageNotFoundError for real, existing pages). Pin it.
  outputFileTracingRoot: path.join(__dirname, "../.."),
};
module.exports = nextConfig;
