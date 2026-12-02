# Cash Lab: five international patterns adapted for Pishbin

This is a shortlist ranked by usefulness to a small business facing a near-term cash decision, not a market-share ranking. Sources are vendor product pages and help guides. The lab borrows workflows, not vendor data or predictions.

| Rank | International rival and documented workflow | Pishbin adaptation in `/decisions/lab` |
| --- | --- | --- |
| 1 | [Float: cash-flow scenarios for big decisions](https://floatapp.com/blog/cash-flow-scenarios-big-decisions) compares alternatives against a base case. | Compare buying a paper cutter now, delaying it, or skipping it. Each path uses the same receipt assumptions, so the comparison isolates the purchase decision. |
| 2 | [Fathom: forecast what-ifs](https://support.fathomhq.com/en/articles/9487016-forecast-what-ifs) compares projected cash on hand between scenarios. | Add a user-selected cash floor, its first breach, days below it, and the worst gap. A dedicated floor is Pishbin’s adaptation, not a claim about Fathom’s UI. |
| 3 | [Agicap: cash management](https://agicap.com/en/products/cash-management/) documents stress tests for liquidity headroom. | Sweep four delays for the largest receivable, keeping the equipment choice fixed and assuming no early collection. Show the customer’s share of the sample invoices alongside the effect. |
| 4 | [Chaser: cash flow](https://help.chaserhq.com/cash-flow) documents receivable forecasting informed by customer payment behavior. | Rank single-invoice timing experiments by the gap they close. Preview one earlier receipt at a time; no payment likelihood or automated outreach. |
| 5 | [Cash Flow Frog: planned vs. actual](https://help.cashflowfrog.com/en/articles/4992488-planned-vs-actual) compares a saved forecast with actual cash flow. | Replay a fictional seven-day snapshot against a separate fictional record. Reconcile the difference to an uncollected invoice and an unplanned repair. |

## Sample story and limits

The 30-day lab uses a fixed November 2026 start date, one starting cash balance in toman, three fictional invoices, and scheduled obligations (including one issued cheque). The reference plan assumes all three invoices clear on their scheduled dates; it is **not** the live decision desk’s conservative baseline. An earlier collection moves a receipt rather than adding a second one. A negative figure is a modeled funding gap, not an available overdraft. The floor only checks end-of-day balances; it does not model intraday clearing, settlement, or bank holidays.

Open the labeled lab link in the real decision desk, or go straight to `/decisions/lab`. Changes are in-memory and resettable. The lab does not use account or invoice APIs, write a ledger, send reminders, or replace failed live data. It does not change the live forecast or the earlier competitive insights.
