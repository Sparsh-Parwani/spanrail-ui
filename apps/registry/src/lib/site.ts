/** Origin used in install snippets. Set NEXT_PUBLIC_REGISTRY_URL in production. */
export const SITE_URL = (process.env.NEXT_PUBLIC_REGISTRY_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const REPO_URL = "https://github.com/Sparsh-Parwani/spanrail-ui";
