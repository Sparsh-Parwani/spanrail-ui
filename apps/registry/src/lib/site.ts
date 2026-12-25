/** Origin used in install snippets. Set NEXT_PUBLIC_REGISTRY_URL in production. */
export const SITE_URL = (process.env.NEXT_PUBLIC_REGISTRY_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const REPO_URL = "https://github.com/Sparsh-Parwani/spanrail-ui";

export const CLOUD_REPO_URL = "https://github.com/Sparsh-Parwani/spanrail-cloud";
export const SPANRAIL_URL = "https://spanrail.vercel.app";

export const AUTHOR_NAME = "Sparsh Parwani";
export const PORTFOLIO_URL = "https://sparshparwaniportfolio.vercel.app/";
