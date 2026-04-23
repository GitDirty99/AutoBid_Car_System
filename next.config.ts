import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    // Allowed hosts for car photo URLs (database, uploads, optional manual links).
    images: {
        remotePatterns: [
            {
                protocol: "https",
                hostname: "images.unsplash.com",
                pathname: "/**"
            },
            {
                protocol: "https",
                hostname: "ik.imagekit.io",
                pathname: "/**"
            },
            {
                protocol: "https",
                hostname: "example.com",
                pathname: "/**"
            }
        ]
    }
};

export default nextConfig;
