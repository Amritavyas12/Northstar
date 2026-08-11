# Correlation rules

These are the rules the seed script (scripts/generateSyntheticData.ts) is
expected to enforce when it is built. No data is generated in this phase.
This document
exists so the generation logic has a single, reviewable specification
instead of being invented inline in code.

Every rule below carries a documented exception. A dataset where every rule
holds without exception reads as a decision tree, not a book of business.
Real books have edge cases, and an advisor reviewing this data should
recognize that texture immediately.

## Household segment and asset band context

Before the numbered rules, a note on aum_total, since several rules refer
to it. Segments are not equal sized boxes, they are a lognormal curve with
soft edges. The bands below are a target center of mass per segment, not a
hard cutoff, and a household can sit slightly outside its segment band when
other factors justify it, for example a long tenured Established household
that has drifted just past 750 thousand without being reclassified yet.

| Household segment | Typical aum_total band |
| --- | --- |
| Emerging | Under 300 thousand |
| Established | 300 thousand to 750 thousand |
| Affluent | 750 thousand to 1.5 million |
| HighNetWorth | 1.5 million to 5 million |
| UltraHighNetWorth | 5 million to roughly 15 million |

Most of the book sits between 300 thousand and 1.5 million, with a long
thinning tail up to roughly 15 million, consistent with a lognormal shape
rather than an even spread across segments.

## The ten rules

### 1. Age drives RMD status

Households where primary_client_age is greater than 72 have rmd_status set
to true and a nonzero rmd_estimated_annual_amount.

Exception: a household whose retirement accounts are entirely Roth in
character can remain false past 72, since an original owner Roth IRA does
not carry a lifetime distribution requirement. The seed script should apply
this exception to a small share of older, Roth heavy households.

### 2. Approaching retirement raises held away 401k estimates

Households with months_to_retirement_estimate at or below 24 and an
employment_status_primary of Employed carry a held_away_401k_estimate
noticeably above the book median, since an active employer plan has not yet
been rolled over.

Exception: a household that already completed a rollover, shown by a
life_event of category JobChange or Retirement more than 24 months old
followed by a matching large_transaction inflow, keeps a low
held_away_401k_estimate even though it is close to retirement, since the
money has already moved.

### 3. Service friction lengthens the meeting gap

Households with a service_tickets_last_90_days_count of three or more show
a days_since_last_meeting value above the book average.

Exception: if the most recent service ticket was resolved within five days
and carries a Positive sentiment, the meeting gap stays at a normal level,
since a fast, well handled resolution does not always create distance from
the relationship.

### 4. Healthy engagement keeps the financial review current

Households in the healthy engaged cohort have a last_financial_review_date
within the past twelve months.

Exception: a small share of healthy engaged households can carry a review
date slightly older than twelve months if a meeting is already scheduled,
since the review date field reflects the last completed review, not the
next planned one.

### 5. Tenure and flow direction outweigh contact frequency for quiet loyal households

Households with tenure_months above 96 and a net_flows_ytd_amount that is
not negative are scored Low by the engagement priority model even when
days_since_last_meeting is high, because sustained tenure and steady flow
carry more weight in that model than contact frequency alone.

Exception: if a quiet loyal household also carries a negative_sentiment_flag
of true, the model score moves to Moderate instead, since a documented
negative sentiment overrides the tenure and flow pattern.

### 6. New relationships are excluded from cohorts that require history

Households with tenure_months below 18 are never classified into the
healthy engaged or quiet loyal cohorts, regardless of how their early
metrics look, because there is not yet enough history to support that
classification.

Exception: none. This is a structural rule about cohort assignment rather
than a behavioral correlation, so it applies without exception.

### 7. Repeated outflows raise the asset movement score

Households with two or more large_transactions_last_180_days_count where
the direction is Outflow score Moderate or High on the asset movement
model.

Exception: an outflow with a transaction_category that names a known,
benign purpose, such as a real estate purchase or an education expense,
does not raise the score, since the movement has an identified cause
rather than being unexplained.

### 8. Scheduled RMD withdrawals do not by themselves signal asset movement

A withdrawal event with is_rmd set to true does not, on its own, raise the
asset movement model score, since a recurring, mandated distribution is
expected rather than anomalous.

Exception: if the RMD withdrawal amount is unusually large relative to
aum_total, or is followed within a short window by an external transfer,
the asset movement score still rises, since size and destination still
matter even for a mandated distribution.

### 9. Concentration flag can be a proxy rather than a true signal

concentration_flag is set to true whenever
largest_position_percent_of_portfolio exceeds 25 percent.

Exception: a household in the Emerging segment with a small
number_of_accounts can cross this threshold simply from having few
accounts to spread across, not from genuine concentration risk. This is
one reason GeographyProxy and DependentsCountProxy are not the only
sensitivity flags worth reviewing, portfolio concentration in a thin
account structure deserves the same scrutiny, and is called out in
household.ts alongside the other sensitivity flags.

### 10. A recent job change or retirement with meaningful held away assets creates a rollover opportunity

Households with a life_event of category JobChange or Retirement within
the past twelve months, and a combined held_away_401k_estimate plus
held_away_ira_estimate above 40 percent of aum_total, are assigned to the
held away rollover opportunity cohort.

Exception: if a financial_plan_update event referencing the rollover
already exists in the same window, the household moves to the healthy
engaged cohort instead, since the opportunity has already been identified
and acted on rather than sitting open.
