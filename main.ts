// main.ts — hands the site in.
//
// Copies app/ and screenshots/ from this repository into the output
// directory and writes dossier.json there, built from them with the
// kit's buildDossier library. Runs on Node 22, standard library only,
// no network. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Fail loudly instead of handing in an empty site: the entry is worthless
// without its app or its screenshots, and a silent copy would hide that.
if (!existsSync(join(repoRoot, "app", "index.html"))) {
  throw new Error("app/index.html is missing — the site was not built");
}
const shotFiles = readdirSync(join(repoRoot, "screenshots")).filter((f) =>
  /\.(png|jpe?g)$/i.test(f),
);
if (shotFiles.length === 0) {
  throw new Error("no screenshots in screenshots/ — take real renders first");
}

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, "app"), join(outDir, "app"), { recursive: true });
cpSync(join(repoRoot, "screenshots"), join(outDir, "screenshots"), {
  recursive: true,
});

const dossier = buildDossier(repoRoot, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 4 * 1024 * 1024 },
  app_max_files: 993,
  app_max_bytes: 16 * 1024 * 1024,
  app_path_max_bytes: 1000,
});
writeFileSync(join(outDir, "dossier.json"), dossier);
console.log(
  `wrote ${join(outDir, "dossier.json")} (${dossier.length} bytes) with ${shotFiles.length} screenshots`,
);
