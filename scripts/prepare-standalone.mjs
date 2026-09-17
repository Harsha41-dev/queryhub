import { cpSync } from "node:fs";

if (process.env.VERCEL) process.exit(0);

// Next standalone output leaves these assets for the hosting provider.
// Sharp also loads platform libraries (including DLLs) outside the JS trace.
for (const directory of ["public", ".next/static", "node_modules/@img"]) {
  cpSync(directory, `.next/standalone/${directory}`, { recursive: true });
}
