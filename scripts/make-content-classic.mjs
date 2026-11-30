import { readFileSync, unlinkSync, writeFileSync } from "node:fs";

const dist = new URL("../dist/", import.meta.url);

function stripModuleSyntax(source) {
  return source.replace(/^export /gm, "").replace(/\nexport \{\};\s*$/, "\n");
}

const classTokens = stripModuleSyntax(readFileSync(new URL("classTokens.js", dist), "utf8"));
const inspectState = stripModuleSyntax(readFileSync(new URL("inspectState.js", dist), "utf8"));
let content = readFileSync(new URL("content.js", dist), "utf8");
content = content.replace(/^import .*;\n/gm, "");
content = content.replace(/\nexport \{\};\s*$/, "\n");

if (/(^|\n)\s*(import|export)\b/.test(content) || content.includes("import(")) {
  console.error("dist/content.js still loads another module.");
  process.exit(1);
}

const wrapper = "(() => {\n";
const wrapperAt = content.indexOf(wrapper);
if (wrapperAt === -1) {
  console.error("dist/content.js is missing the install wrapper.");
  process.exit(1);
}

const inlined = `${content.slice(0, wrapperAt + wrapper.length)}${classTokens}\n${inspectState}\n${content.slice(wrapperAt + wrapper.length)}`;
writeFileSync(new URL("content.js", dist), inlined);
unlinkSync(new URL("classTokens.js", dist));
unlinkSync(new URL("inspectState.js", dist));
