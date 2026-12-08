/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  images: { unoptimized: true },
  // Inclui as migrations no pacote standalone (rodam ao subir o app).
  outputFileTracingIncludes: { "/**": ["./drizzle/**/*"] },
  serverExternalPackages: ["mysql2", "bcryptjs"],
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
  },
  // Nomes dos scripts sem "(equipe)" e "[id]": alguns proxies/CDNs codificam
  // parênteses e colchetes na URL (%28, %5B) e o arquivo deixa de ser encontrado.
  webpack(config, { isServer, dev }) {
    if (!isServer && !dev) {
      config.output.filename = "static/chunks/[contenthash].js";
      config.output.chunkFilename = "static/chunks/[contenthash].js";
    }
    return config;
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
        ],
      },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
};
export default nextConfig;
