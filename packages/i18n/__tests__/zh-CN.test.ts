import fs from "node:fs";
import path from "node:path";

import { parse, TYPE } from "@formatjs/icu-messageformat-parser";
import { IntlMessageFormat } from "intl-messageformat";
import { expect, it } from "vitest";

import { LOCALE_CATALOG } from "../src/locales";
import { I18N_MESSAGE_SECTIONS, loadLocaleMessages } from "../src/messages";

import type { MessageFormatElement } from "@formatjs/icu-messageformat-parser";

// Product names, protocol examples and templates without translatable text.
const invariant = new Set([
  "404",
  "AI",
  "MB",
  "CalDAV",
  "Cookie",
  "Open Food Facts",
  "GitHub",
  "GitHub OAuth",
  "Google",
  "Google OAuth",
  "OpenAI",
  "Azure OpenAI",
  "Anthropic",
  "Google AI",
  "Mistral AI",
  "DeepSeek",
  "Perplexity",
  "Groq",
  "OpenAI Whisper",
  "Groq Whisper",
  "Mistral Voxtral",
  "Azure OpenAI Whisper",
  "Ollama",
  "Obscura",
  "LM Studio",
  "TypeSafe AI",
  "you@example.com",
  "groups, roles",
  "*.apps.googleusercontent.com",
  "{count} × {size}",
  "{food} · {dataset}",
]);

function signature(nodes: MessageFormatElement[], fields = new Set<string>()) {
  for (const node of nodes) {
    if (node.type === TYPE.literal || node.type === TYPE.pound) continue;
    fields.add(`${node.type}:${node.value}`);
    if (node.type === TYPE.tag) signature(node.children, fields);
    if (node.type === TYPE.select || node.type === TYPE.plural) {
      for (const [key, branch] of Object.entries(node.options)) {
        // Chinese has only "other", but explicit values such as =0 carry meaning.
        if (node.type === TYPE.select || key.startsWith("=")) fields.add(`${node.value}:${key}`);
        signature(branch.value, fields);
      }
    }
  }

  return fields;
}

function check(en: unknown, zh: unknown, key: string) {
  if (typeof en === "string" && typeof zh === "string") {
    expect(zh.trim(), key).not.toBe("");
    if (!invariant.has(en) && !en.startsWith("https://")) expect(zh, key).not.toBe(en);
    const message = new IntlMessageFormat(zh, "zh-CN");

    expect(signature(message.getAst()), key).toEqual(signature(parse(en)));

    return;
  }
  if (!en || !zh || typeof en !== "object" || typeof zh !== "object") {
    throw new Error(`Unexpected message type at ${key}`);
  }
  expect(Object.keys(zh).sort(), key).toEqual(Object.keys(en).sort());
  for (const [name, value] of Object.entries(en)) {
    check(value, Reflect.get(zh, name), `${key}.${name}`);
  }
}

it("loads every Simplified Chinese section with the English message contract", async () => {
  const root = path.join(import.meta.dirname, "../src/messages");
  const files = I18N_MESSAGE_SECTIONS.map((name) => `${name}.json`).sort();
  const zh = await loadLocaleMessages("zh-CN");

  expect(LOCALE_CATALOG["zh-CN"].name).toBe("简体中文");
  for (const locale of ["en", "zh-CN"]) {
    expect(
      fs
        .readdirSync(path.join(root, locale))
        .filter((f) => f.endsWith(".json"))
        .sort()
    ).toEqual(files);
  }
  expect(Object.keys(zh).sort()).toEqual([...I18N_MESSAGE_SECTIONS].sort());
  check(await loadLocaleMessages("en"), zh, "zh-CN");
});
