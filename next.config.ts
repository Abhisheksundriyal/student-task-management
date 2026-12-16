import type { NextConfig } from "next";
const config: NextConfig = {
  // Bake the selected storage adapter into the build. No secrets belong here.
  env: { TASK_STORAGE: process.env.TASK_STORAGE || "sqlite" },
  devIndicators: false,
  turbopack: { root: process.cwd() },
};
export default config;
