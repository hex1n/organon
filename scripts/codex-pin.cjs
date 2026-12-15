"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { releases } = require("./baselines.cjs");
const { identify, inventory, identities } = require("./installation-identity.cjs");
const { codexRegistration } = require("./install-plugin.cjs");

const market = "organon-pinned";
const id = "organon@" + market;
const manifest = JSON.stringify({
  name: market, interface: { displayName: "Organon (pinned)" },
  plugins: [{ name: "organon", source: { source: "local", path: "./plugins/organon" },
    policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" }, category: "Developer Tools" }]
}, null, 2) + "\n";
const parent = home => path.join(home, ".codex/organon-pins");
const marketFile = root => path.join(root, ".agents/plugins/marketplace.json");
const plugin = root => path.join(root, "plugins/organon");
const receipt = (revision,digest) => JSON.stringify({revision,plugin:digest}) + "\n";

// Only the installer creates this market. Never publish its identity in a development checkout.
function snapshot(home, root) {
  const bad = { root, status:"DRIFT", reason:"invalid pinned snapshot" };
  try {
    const match = /^([0-9a-f]{40})-([0-9a-f]{64})$/.exec(path.basename(root));
    if (!match || path.dirname(root) !== parent(home)) return bad;
    for (const dir of [parent(home),root,path.join(root,"plugins"),path.join(root,".agents"),path.join(root,".agents/plugins")])
      if (!fs.lstatSync(dir).isDirectory()) return bad;
    if (!fs.lstatSync(marketFile(root)).isFile() || fs.readFileSync(marketFile(root),"utf8") !== manifest) return bad;
    const [, revision, digest] = match;
    const record = path.join(root,"pin.json");
    if (/^0+$/.test(revision) || !fs.lstatSync(record).isFile() ||
        fs.readFileSync(record,"utf8") !== receipt(revision,digest)) return bad;
    const dir = plugin(root);
    if (inventory(dir) !== digest) return bad;
    const [a,b] = ["codex","claude"].map(host =>
      JSON.parse(fs.readFileSync(path.join(dir,"." + host + "-plugin/plugin.json"))));
    if (a.name !== "organon" || a.name !== b.name || a.version !== b.version ||
        typeof a.version !== "string" || !/^\d+\.\d+\.\d+$/.test(a.version)) return bad;
    const release = Object.entries(releases).find(([,r]) => r.revision === revision);
    if (release && (release[0] !== "v" + a.version || release[1].plugin !== digest)) return bad;
    return { root, revision, version:a.version, plugin:digest, status:release ? "RELEASE" : "SNAPSHOT" };
  } catch { return bad; }
}

function pin(home, source, confirm, apply, cli) {
  const info = identify(source);
  if (!["RELEASE","DEVELOPMENT"].includes(info.status)) throw Error("Cannot verify source against Git HEAD");
  const token = info.revision + "-" + info.plugin;
  const root = path.join(parent(home),token);
  console.log("Source:",info.status,info.version,"Target:",id,root);
  const check = () => {
    const state = codexRegistration(home);
    if (state.unknown || (state.registered && state.market !== market))
      throw Error("Resolve organon@organon or ambiguous registration before pinning; no automatic removal");
    if (state.market === market && state.registeredPath !== root)
      throw Error("Different pin registered; back up and retire it separately");
    if (state.registered && state.enabled !== true) throw Error("Pinned plugin disabled or unknown");
    return state;
  };
  const verify = () => {
    if (snapshot(home,root).plugin !== info.plugin) throw Error("Pinned snapshot mismatch; do not overwrite");
  };
  const state = check();
  const exists = fs.lstatSync(root,{throwIfNoEntry:false});
  if (exists) verify();
  if (state.registeredPath === root && !exists) throw Error("Registered snapshot missing");
  const active = () => {
    const [row] = identities(home);
    return row?.market === market && row.enabled && row.root === root &&
      row.status === (info.status === "RELEASE" ? "RELEASE" : "SNAPSHOT") && row.loadedPlugin === info.plugin;
  };
  const current = state.registered && active();
  console.log(current ? "current" : "install");
  if (!apply) return console.log("To apply repeat with --apply --confirm=" + token);
  if (confirm !== token) throw Error("Preview again: --confirm must match source revision and digest");
  if (current) return;

  if (!exists) {
    fs.mkdirSync(parent(home),{recursive:true,mode:0o700});
    if (!fs.lstatSync(parent(home)).isDirectory()) throw Error("Invalid snapshot parent");
    const stage = fs.mkdtempSync(path.join(parent(home),".stage-"));
    try {
      fs.cpSync(plugin(source),plugin(stage),{recursive:true});
      if (inventory(plugin(stage)) !== info.plugin) throw Error("Source changed during snapshot");
      fs.mkdirSync(path.dirname(marketFile(stage)),{recursive:true});
      fs.writeFileSync(marketFile(stage),manifest,{flag:"wx"});
      fs.writeFileSync(path.join(stage,"pin.json"),receipt(info.revision,info.plugin),{flag:"wx"});
      fs.renameSync(stage,root);
    } catch (error) {
      fs.rmSync(stage,{recursive:true,force:true});
      throw error;
    }
  }
  verify();
  if (check().market !== market) cli({runtime:"codex",args:["plugin","marketplace","add",root]});
  if (check().registeredPath !== root) throw Error("Codex did not register the pinned marketplace");
  verify();
  cli({runtime:"codex",args:["plugin","add",id]});
  if (!active()) throw Error("Pinned install not verified; inspect registration and cache before retrying");
  console.log("Verified pinned cache; check activation in a fresh session.");
}

module.exports = { snapshot, pin };
