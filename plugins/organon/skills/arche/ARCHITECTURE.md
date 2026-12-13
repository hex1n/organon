# Architecture design

## Structural decisions

Start with the [system model](REFERENCE.md#system-model). Preserve confirmed boundaries.
For each open structural choice, identify the requirement that makes the alternatives differ.
Use only the checks that affect that choice.

## Drivers and boundaries

Describe a plausible change or failure, the affected operation and what must remain true.
Distinguish a required guarantee from a preference for a particular architecture style.
If two goals conflict, identify which tradeoff needs a decision.

Assign each rule to the authority that can enforce it across all entry points.
Group responsibilities that must change together.
Separate decisions that change for different reasons behind a narrow contract.
Specify what the contract exposes and which implementation details stay private.
Keep ownership distinct from where code runs or data resides.

## Dependency direction

Trace source dependencies separately from runtime calls and permission to change state.
For each critical dependency, name the contract owner, permitted direction and enforcement point.
If a stable policy must survive a provider change, define the required behavior on the policy side.
Show where the application selects and connects the provider.

Check indirect paths through shared packages, generated types and access to shared data.
For a cycle, identify the decisions that depend on each other.
Move the misplaced responsibility or combine inseparable rules before you add another interface.
A new interface does not remove a cycle if its types still require the provider.

## Style and cost of change

Compare structures before you name a pattern.
Test whether a module boundary suffices or a requirement demands separate processes, deployment or storage.
For each additional boundary, identify the failure it contains or the change it isolates.
Include coordination, compatibility and recovery costs.

Rehearse one likely change in each viable structure.
Trace the modules, callers, data and releases that must change together.
Check what stays unchanged. If the change still crosses the proposed boundary, explain what the boundary buys.
Prefer the simpler structure when both meet the same obligations at comparable cost.

## Fitness checks

Turn each decisive structural constraint into a repeatable check, also called an architecture fitness function.
State what it inspects, when it runs and which observation fails it.
Include an allowed change and a plausible violation that the check must distinguish.

For example, callers may depend on public records but must remain independent of a private storage schema.
Change the private schema without a change to the public contract.
An unchanged caller should still build. A caller that imports a private type through a public alias should fail the boundary check.

Use a runtime test for a runtime guarantee.
An import check cannot prove crash isolation.

Attach the check and its limits to the relevant [decision](REFERENCE.md#decision-synthesis).
State what evidence would [reopen the choice](REFERENCE.md#revisit-triggers).
Distinguish proposed checks from results you observed.
