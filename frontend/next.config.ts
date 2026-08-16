import type { NextConfig } from "next";

const isGitHubPages = process.env.GITHUB_ACTIONS === "true";
const isStaticExport = isGitHubPages || process.env.NEXT_STATIC_EXPORT === "true";
const repositoryBasePath = "/wearwill";

const nextConfig: NextConfig = {
  // GitHub Pages is a static host. FastAPI stays separately hosted, so the
  // public API base URL is injected only at the Pages build/deploy stage.
  output: isStaticExport ? "export" : undefined,
  basePath: isGitHubPages ? repositoryBasePath : undefined,
  assetPrefix: isGitHubPages ? `${repositoryBasePath}/` : undefined,
};

export default nextConfig;
