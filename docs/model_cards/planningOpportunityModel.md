# Model card: planningOpportunityModel

## Purpose

Surfaces households where an actionable planning conversation may be
timely: planning goals without a completed plan, proximity to an
estimated retirement date, a meaningful share of assets sitting held
away from the firm, a recent job change or life event, or a financial
review that has gone stale. This model is framed around opportunity, not
risk, and a high score is a potential positive outcome for the household,
never a certainty that it wants to act.

## Inputs

| Feature | Source | Description |
| --- | --- | --- |
| planningGoalsGap | household.planning_goals_count, planning_goals_with_plan_count | Share of stated goals without a completed plan |
| retirementProximity | household.months_to_retirement_estimate, retirement_status | Closeness to the estimated retirement date, only for households not already retired |
| heldAwayRatio | household.held_away_401k_estimate, held_away_ira_estimate, aum_total | Held away retirement assets as a share of total assets |
| recentTransitionEvent | household.job_change_recent_flag, life_event_recent_flag | Whether a job change, retirement, or other life event occurred in the last 12 months |
| reviewStaleness | household.last_financial_review_date | Time since the last completed financial review, or full staleness if none is on file |

## Weights

Defined once in src/models/shared/weights.ts under
PLANNING_OPPORTUNITY_WEIGHTS.

| Feature | Weight |
| --- | --- |
| planningGoalsGap | 0.25 |
| retirementProximity | 0.20 |
| heldAwayRatio | 0.30 |
| recentTransitionEvent | 0.15 |
| reviewStaleness | 0.10 |

## Thresholds

| Score | Category |
| --- | --- |
| 0 to 33 | Low |
| 34 to 66 | Moderate |
| 67 to 100 | Positive |

This model never returns High. A strong score here is framed as an
opportunity worth exploring, not a problem worth escalating.

## Example prediction

Michael and Jennifer Patel (demo_scenario_tag demoHeldAwayRollover) carry
a combined held away balance well above 40 percent of total assets
alongside a recent job change, which puts heldAwayRatio and
recentTransitionEvent at the top of their contributing factors and
produces a Positive score. Robert and Susan Williams
(demo_scenario_tag demoApproachingRetirement) show a real planning goals
gap and a retirement date inside the typical planning window, which is
why their planning opportunity score sits in the Moderate to Positive
range alongside an unrelated elevated asset movement signal driven by a
separate recent liquidation.

## Known limitations

heldAwayRatio depends entirely on advisor reported estimates, since held
away assets are by definition not visible to the firm directly. A stale
or inaccurate estimate on the household record produces a stale or
inaccurate score, and there is no independent source in this prototype to
cross check it against.

## Human in the loop controls

The score never generates or sends any outreach on its own. It only
ranks where a planning conversation may be timely. Whether and how to
raise it with a household is always the advisor's decision, logged to
the audit store after the fact.

## Sensitive feature review

This model does not read age directly, but months_to_retirement_estimate
and retirement_status are close proxies for age, which is exactly why
AgeProxy exists in household.sensitivity_flags. A model risk reviewer
evaluating this model specifically should treat retirementProximity as
the feature most likely to correlate with a protected age category, even
though age itself is never read.
