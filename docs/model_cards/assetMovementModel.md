# Model card: assetMovementModel

## Purpose

Surfaces households where money appears to be moving in a way that may
warrant a conversation: a run of large transactions, a meaningful outflow
relative to total assets, or a recent liquidation. The score is a signal
to understand what happened, never a prediction that a household is
leaving and never a trading directive of any kind.

## Inputs

| Feature | Source | Description |
| --- | --- | --- |
| recentLargeTransactionCount | household.large_transactions_last_180_days_count | Count of large transactions in the last 180 days |
| recentOutflowRatio | timeline, last 90 days | Outflow and non RMD withdrawal amounts as a share of aum_total |
| netFlowYtdRatio | household.net_flows_ytd_amount, aum_total | Year to date net flow as a share of total assets, negative side only |
| largeTransactionRecency | household.days_since_last_large_transaction | Recency of the most recent large transaction, null treated as no signal |
| liquidationEventPresent | timeline, last 30 days | Whether a large transaction or a sizable non RMD withdrawal occurred recently |
| concentrationFlag | household.concentration_flag | Whether the largest position exceeds 25 percent of the portfolio |

## Weights

Defined once in src/models/shared/weights.ts under ASSET_MOVEMENT_WEIGHTS,
so Model Explorer and this document always agree.

| Feature | Weight |
| --- | --- |
| recentLargeTransactionCount | 0.25 |
| recentOutflowRatio | 0.25 |
| netFlowYtdRatio | 0.20 |
| largeTransactionRecency | 0.15 |
| liquidationEventPresent | 0.10 |
| concentrationFlag | 0.05 |

## Thresholds

Score is a weighted sum of normalized features, each on a 0 to 1 scale,
multiplied by 100 and clipped to the 0 to 100 range.

| Score | Category |
| --- | --- |
| 0 to 33 | Low |
| 34 to 66 | Moderate |
| 67 to 100 | High |

This model never returns Positive. It is framed around attention, not
opportunity.

## Example prediction

David Chen (demo_scenario_tag demoElevatedAssetMovement) shows two or
more large outflows in the last 180 days with no benign explanation
attached, which drives recentLargeTransactionCount and
recentOutflowRatio to the top of his contributing factors and produces a
High score. The explanation names the transaction pattern and the number
of days since the most recent one rather than asserting he intends to
leave.

## Known limitations

The schema has no explicit account status field, so an account closing
event is approximated elsewhere, in prioritizationService, as a single
large transaction moving at least 15 percent of total assets. This model
itself does not attempt that distinction and treats a large but
entirely benign transaction, such as a documented real estate purchase,
the same as an unexplained one unless the seed data tags the transaction
category, which the synthetic generator does for its own benign outflow
exception cases.

## Human in the loop controls

The score never triggers any action on its own. An advisor reviews the
explanation, decides whether a conversation is warranted, and any
resulting action is logged to the audit store through feedbackService and
auditService, not by this model.

## Sensitive feature review

This model does not read age, marital status, employment status, region,
or any other field on household.sensitivity_flags. Its inputs are asset
and transaction figures only. concentration_flag deserves a second look
in the Emerging segment specifically, since correlation rule 9 in
docs/correlations.md documents that a thin account structure can trip
this flag without genuine concentration risk, which is why
PortfolioConcentrationProxy exists on the household record.
