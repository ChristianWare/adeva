import type { NextConfig } from "next";

// Event photos uploaded from the admin live on Cloudinary, in this
// account only (CLOUDINARY_CLOUD_NAME).
const cloud = process.env.CLOUDINARY_CLOUD_NAME?.trim();

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  experimental: {
    // No dev build cache kept on disk between runs of npm run dev: with
    // it, a restart after an update could keep serving an old copy of a
    // route (deleting or cancelling a booking failed that way). A restart
    // now always builds from the files as they are.
    turbopackFileSystemCacheForDev: false,
  },
  // The PDFs (receipts and signed forms) are made on the server in the
  // site's fonts, read from public/fonts: ship them with every function.
  outputFileTracingIncludes: {
    "/**": ["./public/fonts/*.ttf"],
    // Brand assets: the photos it crops to post and story sizes.
    "/api/admin/assets/photo": [
      "./public/images/*.jpg",
      "./public/images/*.png",
      "./public/images/events/*.jpg",
    ],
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
