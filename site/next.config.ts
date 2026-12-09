import path from "node:path";
import type { NextConfig } from "next";

const raiz = path.join(import.meta.dirname, "..");

const nextConfig: NextConfig = {
  // marca.json fica na raiz do repositório (compartilhado com /reels)
  turbopack: { root: raiz },
  outputFileTracingRoot: raiz,
  poweredByHeader: false,
  async headers() {
    // Só carrega coisas do próprio site. Em desenvolvimento o Next precisa de eval.
    const csp = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; ");
    const seguranca = [
      { key: "Content-Security-Policy", value: csp },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ];
    const privado = [
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      { key: "Cache-Control", value: "no-store" },
    ];
    return [
      { source: "/:path*", headers: seguranca },
      { source: "/cv/:path*", headers: privado },
      { source: "/pagar/:path*", headers: privado },
      { source: "/baixar/:path*", headers: privado },
      { source: "/documento/:path*", headers: privado },
      { source: "/conta", headers: privado },
      { source: "/entrar", headers: privado },
      { source: "/painel/:path*", headers: privado },
      { source: "/painel", headers: privado },
    ];
  },
};

export default nextConfig;
