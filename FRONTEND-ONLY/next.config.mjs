/** @type {import('next').NextConfig} */
const nextConfig = {
    serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
    // Pages that were removed in December 2026. Old links and search results still arrive somewhere useful.
    redirects: async () => [
        { source: "/pages/schedule-builder", destination: "/pages/planner", permanent: true },
        { source: "/pages/professor-analytics", destination: "/pages/professor-comparison", permanent: true },
    ],
};

export default nextConfig;
