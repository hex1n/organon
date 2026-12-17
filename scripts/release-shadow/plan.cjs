#!/usr/bin/env node
"use strict";

const { changes, plan, sha }=require("./scope.cjs");
const { profile }=require("../baselines.cjs");
const { resolve }=require("node:path");

function prepare(head,{baselineEstablished=false,outstanding=[],escalations=[]}={}) {
  const base=profile().shipping.revision;
  const files=changes(base,head,resolve(__dirname,"../.."));
  const scope=plan(files,{first:!baselineEstablished,outstanding,escalations});
  const snapshot={base,head,files,...scope};
  return {snapshot,pin:sha(JSON.stringify(snapshot))};
}
if (require.main===module) {
  try {
    if (process.argv.length!==3) throw Error("Usage: node scripts/release-shadow/plan.cjs FULL_COMMIT_SHA");
    console.log(JSON.stringify(prepare(process.argv[2]),null,2));
  } catch (e) {
    console.error("No shadow plan: "+e.message.split("\n")[0]);
    process.exitCode=2;
  }
}
module.exports={prepare};
