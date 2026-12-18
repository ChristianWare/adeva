import type { NextConfig } from "next";

// Event photos uploaded from the admin live on Cloudinary, in this
// account only (CLOUDINARY_CLOUD_NAME).
const cloud = process.env.CLOUDINARY_CLOUD_NAME?.trim();

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // The PDFs (receipts and signed forms) are made on the server in the
  // site's fonts, read from public/fonts: ship them with every function.
  outputFileTracingIncludes: {
    "/**": ["./public/fonts/*.ttf"],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: cloud ? `/${cloud}/image/upload/**` : "/**",
      },
    ],
  },
};

export default nextConfig;
