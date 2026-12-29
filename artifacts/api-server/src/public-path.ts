import { fileURLToPath } from "node:url";

// Both src/ (development source) and dist/ (bundled server) are one level
// below the artifact root. Do not depend on the process working directory.
export const publicDirectory = fileURLToPath(new URL("../public/", import.meta.url));
