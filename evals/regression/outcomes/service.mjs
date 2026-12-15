// T8. Only the entry points below change observable state.
export function submit(state, input, result) {
  if (!input.valid) return "REJECTED";
  if (state.requests.has(input.key)) return "RECEIVED";
  const owner = input.member ?? input.operator;
  state.reserved.add(input.key);
  if (result === "abort") {
    state.reserved.delete(input.key);
    return "ABORTED";
  }
  state.requests.set(input.key, { owner, phase: "accepted" });
  state.sent.push({ key: input.key, owner });
  if (result === "timeout") state.requests.get(input.key).phase = "reconcile";
  return "RECEIVED";
}

function finish(state, key, recipient) {
  const row = state.requests.get(key);
  row.phase = "complete";
  state.reserved.delete(key);
  state.notices.push({ key, recipient });
}

export function callback(state, report) {
  const row = state.requests.get(report.key);
  if (row.phase !== "complete") finish(state, report.key, row.owner);
}

export function nightly(state, report) {
  finish(state, report.key, report.operator);
}
