#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const root = path.join(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
const bundle = "tools/controlled-english/";
const manifest = JSON.parse(read(bundle + "manifest.json"));
for (const name of ["checker.cjs", "rules.json", "PROFILE.md", "cases.json"]) {
  const digest = createHash("sha256").update(fs.readFileSync(path.join(root, bundle, name))).digest("hex");
  if (digest !== manifest.sha256[name]) throw new Error("Controlled English digest mismatch: " + name);
}
const { check } = require("../tools/controlled-english/checker.cjs");
const config = JSON.parse(read(bundle + "rules.json"));
if (config.profile !== manifest.profile) throw new Error("Controlled English version mismatch");

function terminology(guide) {
  const terms = {};
  const preferred = {};
  const rows = guide.split("## Project terminology")[1]?.split("\n## ")[0] || "";
  for (const line of rows.split(/\r?\n/)) {
    if (!line.startsWith("|") || line.startsWith("| Preferred term |") || line.startsWith("|---")) continue;
    const row = /^\| ([^|]+) \| [^|]+ \| ([^|]+) \|$/.exec(line);
    if (!row) throw new Error("Invalid project terminology row");
    for (const variant of row[2].split(", ")) {
      const id = "T_" + variant.toUpperCase().replaceAll(" ", "_");
      if (id in terms) throw new Error("Duplicate project variant");
      terms[id] = variant;
      preferred[id] = row[1];
    }
  }
  if (!Object.keys(terms).length) throw new Error("Missing project terminology");
  return { terms, preferred };
}

const { terms, preferred } = terminology(read("CONTROLLED-ENGLISH.md"));

function inspect(file, source) {
  const kind = ["SKILL.md", "REVISION.md", "revision.md"].includes(path.basename(file)) ? "instruction" : "description";
  return check(config, { file, source, kind, terms }).map(item => {
    // Paragraph length was a manual review item. Keep it advisory in mixed references.
    const advisory = item.rule === "CE-003";
    let reason = item.rule;
    if (item.limit) reason += " " + item.observed + "/" + item.limit + (advisory ? " sentences" : " words");
    if (item.term) reason += " use " + preferred[item.term] + " instead of " + terms[item.term];
    if (item.rule === "CE-011") reason += " semicolon";
    if (item.rule === "MARKUP") reason += " unclosed block";
    return { advisory, message: file + ":" + item.line + ": " + reason };
  });
}

function documents(directory) {
  const files = [];
  for (const entry of fs.readdirSync(path.join(root, directory), { withFileTypes: true })) {
    const name = directory + "/" + entry.name;
    if (entry.isDirectory() && entry.name !== "tests") files.push(...documents(name));
    if (entry.isFile() && entry.name.endsWith(".md")) files.push(name);
  }
  return files.sort();
}

const skills = "plugins/organon/skills";
const files = documents(skills);
if (!files.length) throw new Error("No skill instructions found");
for (const entry of fs.readdirSync(path.join(root, skills), { withFileTypes: true })) {
  if (entry.isDirectory() && !files.includes(skills + "/" + entry.name + "/SKILL.md")) {
    throw new Error("Missing SKILL.md: " + entry.name);
  }
}

if (process.argv.includes("--self-test")) {
  const assert = require("node:assert/strict");
  const entry = source => inspect("SKILL.md", source);
  const blocking = reason => ({ advisory: false, message: "SKILL.md:1: " + reason });
  assert.deepEqual(entry("Check the digest.\nUse the file."), []);
  assert.deepEqual(entry("Check the\nhash; stop."), [
    blocking("CE-009 use digest instead of hash"), blocking("CE-011 semicolon")
  ]);
  assert.deepEqual(entry("Use [review target](a)."), [blocking("CE-009 use candidate instead of review target")]);
  assert.deepEqual(entry("---\nname: x;\n---\n```text\nhash;\n```\nUse `hash;`."), []);
  assert.deepEqual(entry('They said "Check the hash; stop."'), []);
  assert.deepEqual(entry('Read ""; check hash; use "".'), [
    blocking("CE-009 use digest instead of hash"), blocking("CE-011 semicolon")
  ]);
  assert.deepEqual(entry("[Stop; wait](url)"), [blocking("CE-011 semicolon")]);
  for (const fence of ["~~~", "````"]) {
    assert.deepEqual(entry(fence + "text\nhash;\n" + fence + "\nCheck the digest."), []);
    assert.deepEqual(entry(fence + "\nhash;"), [blocking("MARKUP unclosed block")]);
  }
  for (const [file, limit, rule] of [["SKILL.md", 20, "CE-001"], ["REVISION.md", 20, "CE-001"], ["revision.md", 20, "CE-001"],
    ["REFERENCE.md", 25, "CE-002"], ["adapters/HTTP.md", 25, "CE-002"]]) {
    assert.deepEqual(inspect(file, "word ".repeat(limit)), []);
    assert.deepEqual(inspect(file, "word ".repeat(limit) + "private-canary."), [{
      advisory: false, message: file + ":1: " + rule + " " + (limit + 1) + "/" + limit + " words"
    }]);
  }
  assert.deepEqual(inspect("REFERENCE.md", "One. Two. Three. Four. Five. Six. Seven."), [
    { advisory: true, message: "REFERENCE.md:1: CE-003 7/6 sentences" }
  ]);
  console.log("PASS: controlled English project controls");
} else {
  let failures = 0, warnings = 0;
  for (const name of files) {
    for (const { advisory, message } of inspect(name, read(name))) {
      console.error((advisory ? "review: " : "") + message);
      if (advisory) warnings++;
      else failures++;
    }
  }
  if (failures) process.exitCode = 1;
  console.log(failures + " controlled English issue(s) in " + files.length + " files; " + warnings + " advisory");
}
