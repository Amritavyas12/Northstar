# Model card: engagementPriorityModel

## Purpose

Prioritizes which relationships may warrant a proactive engagement
conversation: a long gap since the last meeting or contact, a run of
service tickets, negative sentiment, or low meeting frequency over the
past year. A long, quiet, but otherwise stable relationship is not
automatically treated as at risk, per correlation rule 5 in
docs/correlations.md.

## Inputs

| Feature | Source | Description |
| --- | --- | --- |
| daysSinceLastMeeting | household.days_since_last_meeting | Days since the last advisor meeting |
| daysSinceLastContact | household.days_since_last_contact_any_channel | Days since the last contact of any kind |
| serviceTicketVolume | household.service_tickets_last_90_days_count | Service tickets logged in the last 90 days |
| negativeSentiment | household.negative_sentiment_flag | Whether a recent service ticket carried negative sentiment |
| meetingFrequencyGap | household.meetings_last_12_months_count | Meetings held in the last 12 months, inverted so fewer meetings raise the score |
| tenureStabilityDampener | household.tenure_months, net_flows_ytd_amount | A fixed point reduction when tenure exceeds 96 months and flow is not negative |

## Weights

Defined once in src/models/shared/weights.ts under
ENGAGEMENT_PRIORITY_WEIGHTS. The dampener is not a weighted feature, it
is a fixed 15 point reduction defined alongside the weights as
ENGAGEMENT_PRIORITY_TENURE_DAMPENER_POINTS, applied once when its
condition is met.

| Feature | Weight |
| --- | --- |
| daysSinceLastMeeting | 0.25 |
| daysSinceLastContact | 0.15 |
| serviceTicketVolume | 0.20 |
| negativeSentiment | 0.20 |
| meetingFrequencyGap | 0.20 |
| tenureStabilityDampener | fixed reduction of 15 points, not a weight |

## Thresholds

| Score | Category |
| --- | --- |
| 0 to 33 | Low |
| 34 to 66 | Moderate |
| 67 to 100 | High |

## Example prediction

Maria Rodriguez (demo_scenario_tag demoServiceFriction) has three or more
service tickets in the last 90 days and a meeting gap above the book
average, which puts serviceTicketVolume and daysSinceLastMeeting at the
top of her contributing factors and produces a High score. Dorothy
Alvarado (demo_scenario_tag demoQuietLoyalWithSentimentException) shows
the opposite case worth noting: long tenure and a stable flow would
normally pull her score down through the dampener, but a documented
negative sentiment event overrides that pattern, which is why her score
lands in the Moderate range rather than Low even with sparse contact.

## Known limitations

Sentiment on a service ticket is a categorical field set at generation
time in this prototype, not the output of a real sentiment analysis
system. A production version would need a defined source for that field
before this model could be trusted at the same weight.

## Human in the loop controls

The score never triggers outreach on its own. It ranks who may warrant a
conversation this cycle. The advisor decides whether and how to reach
out, and that decision is logged to the audit store, not inferred from
the score.

## Sensitive feature review

This model does not read age, marital status, dependents, region, or
digital engagement score. household.sensitivity_flags still applies at
the household level regardless of which model is looking at a given
record, and a reviewer should treat EmploymentStatusProxy and
AgeProxy as general cautions when interpreting why a household's
underlying activity level looks the way it does, even though this model
does not consume those fields directly.
