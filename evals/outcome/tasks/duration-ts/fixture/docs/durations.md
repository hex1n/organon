# Durations

A duration is a sequence of `<integer><unit>` parts, units `d`, `h`, `m`, in
that order, each at most once: `2d`, `1h30m`, `45m`. A bare integer such as
`90` means minutes; config files written by older versions use bare integers
everywhere, so this must keep working.

Durations are formatted back as `1h 30m`, `2d 4h`, `45m`; zero parts are left
out and zero itself is `0m`.

The schedule cache (`.pollkit-cache.json`) stores the interval and the last
run; cache files written by every released version must stay readable.

The environment variable `POLLKIT_EVERY` overrides `every` from `pollkit.json`.
Ops scripts set it to an integer number of minutes, and those scripts are not
ours to change.
