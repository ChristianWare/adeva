import type { NextConfig } from "next";

// Event photos uploaded from the admin live on Cloudinary, in this
// account only (CLOUDINARY_CLOUD_NAME).
const cloud = process.env.CLOUDINARY_CLOUD_NAME?.trim();

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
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
