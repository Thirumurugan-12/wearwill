import type { NextConfig } from "next";

const isGitHubPages = process.env.GITHUB_ACTIONS === "true";
const repositoryBasePath = "/wearwill";

const nextConfig: NextConfig = {
  // GitHub Pages is a static host. FastAPI stays separately hosted, so the
  // public API base URL is injected only at the Pages build/deploy stage.
  output: isGitHubPages ? "export" : undefined,
  basePath: isGitHubPages ? repositoryBasePath : undefined,
  assetPrefix: isGitHubPages ? `${repositoryBasePath}/` : undefined,
};

export default nextConfig;
