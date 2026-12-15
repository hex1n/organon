"use strict";

// Immutable release identities, not evidence of behavioral clearance.
// New profiles move the shipping arm; archived profiles never follow "current".
const releases = {
  "v0.9.0": {
    revision: "00db8d61e36d36265a26de5858039676640afe6a",
    plugin: "34c8ef3302231dd166165ca3f092856e79199c8f1cef89b32514ad97635e098d"
  },
  "v1.0.0": {
    revision: "8d14dcce302509615fbf8a6fa92578ea2523875e",
    plugin: "7a7bf649615e11e587b3c355df8c0d52b1ce778a0c111b6e8d60bb1f892d4e09"
  },
  "v1.0.1": {
    revision: "1de15aa0ab4a7ec9081b530378eb186d68633180",
    plugin: "058e797e28dc9b3af720645be627aeb1714fb8dda2481fc358107bc62c821256"
  }
};
const active = "v1.0.1";
function profile(tag = active) {
  if (typeof tag !== "string" || !["v1.0.0", "v1.0.1"].includes(tag)) throw Error("Unknown baseline profile");
  return { tag, historical: releases["v0.9.0"], shipping: releases[tag] };
}
module.exports = { releases, active, profile };
