const fs = require("fs");
const path = require("path");
const dir = __dirname;
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".html"));
const texts = new Map();
function add(s, file) {
  s = s.replace(/\s+/g, " ").trim();
  if (!s || s.length < 2) return;
  if (!texts.has(s)) texts.set(s, new Set());
  texts.get(s).add(file);
}
for (const f of files) {
  let html = fs.readFileSync(path.join(dir, f), "utf8");
  html = html.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "");
  const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1];
  if (title) add("TITLE: " + title.trim(), f);
  const attrRe = /(alt|placeholder|aria-label)="([^"]+)"/g;
  let mm;
  while ((mm = attrRe.exec(html))) add("ATTR " + mm[1] + ": " + mm[2], f);
  const body = (html.match(/<body[\s\S]*<\/body>/i) || [html])[0];
  const stripped = body.replace(/<[^>]+>/g, "\n");
  stripped.split("\n").forEach((line) => add(line, f));
}
const arr = [...texts.keys()].sort();
fs.writeFileSync(path.join(dir, "i18n-extract.txt"), arr.join("\n"), "utf8");
console.log("COUNT", arr.length);
