// Builds src/assets/icons/iconify-subset.json: only the Iconify icons the admin actually uses,
// so the UI never calls api.iconify.design at runtime (works offline, no third-party request).
//
//   npm run icons          (needs the devDependencies @iconify-json/solar, @iconify-json/bx, @iconify/utils)
//
// Re-run after adding a new icon="prefix:name" anywhere under src/. The output is committed.
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { getIcons } from "@iconify/utils";

const require = createRequire(import.meta.url);
const SETS = { solar: "@iconify-json/solar/icons.json", bx: "@iconify-json/bx/icons.json" };

const names = new Set();
const walk = (dir) => {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|jsx?)$/.test(f)) {
      for (const m of readFileSync(p, "utf8").matchAll(/["'`]((?:solar|bx):[a-z0-9-]+)["'`]/g)) names.add(m[1]);
    }
  }
};
walk("src");

const out = [];
for (const [prefix, mod] of Object.entries(SETS)) {
  const wanted = [...names].filter((n) => n.startsWith(`${prefix}:`)).map((n) => n.slice(prefix.length + 1));
  if (!wanted.length) continue;
  const subset = getIcons(require(mod), wanted);
  if (!subset) throw new Error(`no icons found for ${prefix}`);
  const missing = wanted.filter((n) => !subset.icons[n] && !subset.aliases?.[n]);
  if (missing.length) throw new Error(`${prefix}: missing icons ${missing.join(", ")}`);
  out.push(subset);
}
mkdirSync("src/assets/icons", { recursive: true });
writeFileSync("src/assets/icons/iconify-subset.json", JSON.stringify(out));
console.log(`icons: ${names.size} used -> src/assets/icons/iconify-subset.json`);
