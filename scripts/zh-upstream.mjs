import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const base = "218b597c0dc89d1cd039944344f172860f07ed2a";
const target = process.argv[2];
const dir = "packages/i18n/src/messages/en";
if (!target || !/^[0-9a-f]{40}$/.test(target)) throw Error("Pass the full upstream commit SHA");

function git(...args) {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

function catalog(sha) {
  const messages = new Map();
  function visit(key, value) {
    if (typeof value === "string") messages.set(key, value);
    else for (const [child, entry] of Object.entries(value)) visit(key + "." + child, entry);
  }
  for (const file of git("ls-tree", "--name-only", sha + ":" + dir).split("\n")) {
    if (!file.endsWith(".json")) continue;
    visit(file.slice(0, -5), JSON.parse(git("show", sha + ":" + dir + "/" + file)));
  }
  if (!messages.size) throw Error("No English messages found at " + sha);
  return messages;
}

const previous = catalog(base);
const next = catalog(target);
const report = { base, target, added: [], removed: [], changed: [] };
const pattern = /\{[\w.]+(?:,\s*(?:select|plural|selectordinal|date|time|number))?|<\/?\w+>|=\d+\s*\{|#/g;
for (const [key, before] of previous) {
  const after = next.get(key);
  if (after === undefined) report.removed.push({ key, before });
  else if (before !== after) {
    const placeholdersChanged = String(before.match(pattern)) !== String(after.match(pattern));
    report.changed.push({ key, before, after, placeholdersChanged });
  }
}
for (const [key, after] of next) {
  if (!previous.has(key)) report.added.push({ key, after });
}
writeFileSync("zh-upstream.json", JSON.stringify(report, null, 2) + "\n");
process.stdout.write(
  `上游 ${target}，新增 ${report.added.length}，删除 ${report.removed.length}，变更 ${report.changed.length}。\n`
);
