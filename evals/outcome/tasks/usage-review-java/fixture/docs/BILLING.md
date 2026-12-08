# Billing rules

## Accounts and days

Customers are billed per calendar day in their account's time zone
(`Account.zone()`); accounts exist in many zones, east and west of UTC. A day
runs from local midnight to the next local midnight, start included and end
excluded: an event at exactly midnight belongs to the day that starts then.
Days with a daylight-saving change are 23 or 25 hours long.

## Daily usage

The daily usage of an account is the sum of `bytes` over the account's events
in that day. Large accounts write well over 2 GiB a day.

Invoices show daily usage in GiB (1 GiB = 1073741824 bytes) with two decimals,
rounded **up**: any started hundredth of a GiB is billed.

A day's usage is reported once, after the day is over in the account's zone;
the reporting job never revisits a day it has reported.

## Reading events

`UsageRepository` returns events ordered by time. Events arrive late and are
inserted with their original timestamp while reports run, so offset-based
paging can skip or repeat events; read with `pageAfter`, which continues after
the last event seen.
