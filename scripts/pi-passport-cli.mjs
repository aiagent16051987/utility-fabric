#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { analyzePiSource } from "./pi-passport-ast.mjs";

const files = process.argv.slice(2);
if (!files.length) {
  process.stderr.write("Usage: npm run passport:inspect -- <file.js|file.ts|file.jsx|file.tsx> [...files]\\n");
  process.exitCode = 2;
} else {
  const reports = [];
  let failed = false;
  for (const fileName of files) {
    try {
      const source = await readFile(fileName, "utf8");
      const report = analyzePiSource(source, fileName);
      reports.push(report);
      if (!report.syntaxValid) failed = true;
    } catch (error) {
      reports.push({
        fileName,
        error: error instanceof Error ? error.message : "Unable to inspect file."
      });
      failed = true;
    }
  }
  process.stdout.write(JSON.stringify({ reports }, null, 2) + "\\n");
  if (failed) process.exitCode = 1;
}
