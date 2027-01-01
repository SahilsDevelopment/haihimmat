import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const banned = /\b(outbid|bid|auction|beat|stake|win|game|donation)\b/i;
const roots = [path.resolve("dist"), path.resolve("src"), path.resolve("data"), path.resolve("public"), path.resolve("index.html"), path.resolve("README.md")];

async function walk(target) {
  const info = await stat(target);
  if (info.isFile()) return [target];
  const entries = await readdir(target);
  const files = [];
  for (const entry of entries) {
    files.push(...(await walk(path.join(target, entry))));
  }
  return files;
}

const files = [];
for (const root of roots) files.push(...(await walk(root)));

const hits = [];
for (const file of files) {
  if (!/\.(html|js|css|json|tsx|ts|svg|txt|md)$/i.test(file) && path.basename(file) !== "index.html") continue;
  let text = await readFile(file, "utf8");
  // React's keyboard map uses the Windows key alias Win:"OS". That is not site copy.
  if (file.endsWith(".js")) text = text.replaceAll('Win:"OS"', 'Meta:"OS"');
  const match = text.match(banned);
  if (match) hits.push(`${file}: ${match[0]}`);
}
if (hits.length) {
  console.error(hits.join("\n"));
  process.exit(1);
}
console.log(`banned-word check passed for ${files.length} files`);
