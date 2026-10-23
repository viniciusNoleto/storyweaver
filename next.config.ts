import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Os testes E2E sobem um `next dev` próprio; uma pasta de build separada evita
  // conflito com o servidor de desenvolvimento rodando ao mesmo tempo.
  distDir: process.env.NEXT_DIST_DIR || '.next',
};

export default nextConfig;
