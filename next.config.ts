import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client", "bullmq", "ioredis", "nodemailer"],
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
