import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No R2/D1 incremental cache: every page is dynamic.
export default defineCloudflareConfig({});
