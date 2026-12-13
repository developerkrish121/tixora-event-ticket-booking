// @vitest-environment node
import { describe, expect, it } from "vitest";
import { access, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import config from "../vite.config";

describe("Vite configuration", () => {
  it("loads public frontend variables from the monorepo root", () => {
    expect(config.envDir).toBe("..");
  });

  it("references an existing favicon instead of producing a browser 404", async () => {
    const clientRoot = fileURLToPath(new URL("..", import.meta.url));
    const html = await readFile(`${clientRoot}/index.html`, "utf8");
    expect(html).toContain('href="/favicon.svg"');
    await expect(access(`${clientRoot}/public/favicon.svg`)).resolves.toBe(
      undefined,
    );
  });
});
