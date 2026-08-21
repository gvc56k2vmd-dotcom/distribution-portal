# Distribution Portal — transport projections

Card / top-up / balance live data is owned by the **Transport Microservice**.

Use `@fairpay/transport-sync-client` and projection tables from  
[`Transport Service/brief/projections.sql`](../../Transport%20Service/brief/projections.sql):

- `proj_card_transaction`
- `proj_card_topup`
- `proj_card_balance`

Do not call FairPay Dash or POS from the Distribution API.
