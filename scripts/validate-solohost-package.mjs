import {readFile} from "node:fs/promises";

const endpoint = "https://solohost-nohcqud24xwnsmna.staging.piappengine.com/api/apps/validate";
const composeYaml = await readFile(new URL("../solohost/docker-compose.yml", import.meta.url), "utf8");
const configOptionsYaml = await readFile(new URL("../solohost/config_options.yml", import.meta.url), "utf8");

async function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

let lastError;
for (let attempt = 1; attempt <= 5; attempt += 1) {
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ composeYaml, configOptionsYaml }),
      signal: AbortSignal.timeout(15_000)
    });
    const result = await response.json().catch(() => null);
    if (response.status >= 500) {
      lastError = new Error("SoloHost validator temporarily returned HTTP " + response.status + ".");
    } else if (!response.ok || !result || result.ok !== true) {
      const errors = Array.isArray(result?.errors) ? result.errors.join("\n") : "Unexpected validator response.";
      throw new Error("SoloHost package validation failed:\n" + errors);
    } else {
      process.stdout.write("SoloHost hosted validator: Result: OK\n");
      process.exit(0);
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("SoloHost package validation failed:")) {
      throw error;
    }
    lastError = error instanceof Error ? error : new Error("Unknown validator error.");
  }
  if (attempt < 5) {
    process.stderr.write("SoloHost validator attempt " + attempt + " failed transiently; retrying.\n");
    await wait(10_000);
  }
}
throw new Error("SoloHost hosted validator did not respond successfully after five attempts: " + (lastError?.message ?? "unknown error"));
