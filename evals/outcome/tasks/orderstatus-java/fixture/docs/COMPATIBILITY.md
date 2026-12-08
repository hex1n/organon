# Compatibility

## Partner status feed

Partners receive order status through the v1 status feed (`PartnerFeed`). Feed
v1 knows exactly six two-letter codes: NW, PD, PK, SH, DL, CN. Partner systems
reject a feed line with any other code, and they cannot upgrade on our schedule.

A status introduced after v1 is never sent as a new code. The feed reports such
an order with the code of the most recent v1 status the order was in.

## Warehouse export

The warehouse system imports `orders.csv` (see `CsvExport`). Its `status_id`
column is the numeric id of the status. Ids already in use are stored in the
warehouse database and must never change meaning.

## Internal JSON

`OrderJson` is read only by our own services and uses status names.
