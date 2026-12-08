# Customer-facing status

Customers see an order's status in two places: the status email sent on each
change (`OrderService` through `CustomerNotifier`) and the tracking page
(`TrackingPage`). Both use the wording in `CustomerMessages`.

Customers only ever see the six v1 statuses (see COMPATIBILITY.md). An order in
a status introduced after v1 is shown with the most recent v1 status it was in.
A change that leaves the status the customer sees unchanged sends no email.
