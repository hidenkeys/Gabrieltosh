import { brotliCompressSync, constants } from "node:zlib";
import { readdir, readFile, writeFile } from "node:fs/promises";

const assets = new URL("../dist/assets/", import.meta.url);
for (const file of await readdir(assets)) {
  if (!/^[\w.-]+\.(css|js)$/.test(file)) continue;
  const source = await readFile(new URL(file, assets));
  if (source.length < 1024) continue;
  const compressed = brotliCompressSync(source, {
    params: { [constants.BROTLI_PARAM_QUALITY]: 6 },
  });
  await writeFile(new URL(file + ".br", assets), compressed);
}
