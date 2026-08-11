# Cohort design note

I ran a book that grew from just over a hundred households to about three
hundred and fifty, across three distinct phases of my own career: building
a mass affluent practice out of a bank channel, moving that book upmarket
as clients accumulated and referred their own peers, and finally spending
the last stretch managing a book that had quietly become retirement heavy.
When I think back on that book, it never sorted itself into a clean
distribution of risk scores. It sorted itself into a handful of situations
I recognized on sight, usually within the first minute of pulling up a
household.

Most of the book, on any given afternoon, needed nothing from me at all.
That is the healthy engaged group, and it is deliberately the largest
cohort here, because that is what a well run book actually looks like. A
close second familiar group was the quiet ones, the households that never
called, never complained, and were often my most loyal relationships
precisely because nothing was wrong. A data scientist building this dataset
from first principles might treat low contact as a warning sign. An
advisor knows better, low contact is often a compliment.

Then there are the situations that actually drove my calendar: a
household approaching retirement with real planning gaps still open, a
household past seventy two with mandated distributions to manage well, a
relationship showing friction through the service desk, money that had
started moving in a way worth understanding, an employer plan sitting
held away that belonged in the household view of the world, and the newer
relationships still finding their footing in the first year and a half.
Eight cohorts, not twenty, because twenty situations is not how a working
book actually presents. It presents as a handful of recognizable patterns
at different scales, plus a long tail of everything else, and this dataset
is built to feel like that tail rather than like a spreadsheet of
independent random variables.

The three models referenced below, the engagement priority model, the
planning opportunity model, and the asset movement model, map directly
onto the three questions I actually asked myself about a household: is
this relationship healthy, is there a planning conversation waiting to
happen, and is money moving in a way I should understand. Every cohort
below is defined in terms of how it should land on those three models, not
just in terms of raw fields, because the fields are only useful to the
extent they produce a score an advisor would recognize as correct.

## Cohort summary

| Cohort | Target proportion |
| --- | --- |
| Healthy engaged relationships | 35 percent |
| Quiet loyal relationships | 15 percent |
| Approaching retirement with planning opportunity | 12 percent |
| Active RMD population | 8 percent |
| Service friction | 6 percent |
| Elevated asset movement signal | 10 percent |
| Held away rollover opportunity | 8 percent |
| New relationships under 18 months | 6 percent |
| Total | 100 percent |

## a. Healthy engaged relationships, roughly 35 percent

The backbone of the book. Regular contact, a current financial plan, no
open friction, and flows that are flat or positive.

Expected model profile: engagement priority model Low, planning
opportunity model Low to Moderate, asset movement model Low.

Driven by correlation rule 4 in docs/correlations.md, and represents the
baseline case that the other cohorts deviate from. Excluded from this
cohort by rule 6 if tenure_months is below 18, no matter how clean the
early metrics look.

## b. Quiet loyal relationships, roughly 15 percent

Long tenured households with infrequent contact that is not a warning
sign, because tenure and flow direction explain the quiet rather than
disengagement explaining it.

Expected model profile: engagement priority model Low despite an above
average days_since_last_meeting, planning opportunity model Low, asset
movement model Low.

Driven by correlation rule 5, including its exception, a quiet loyal
household with a negative_sentiment_flag moves to Moderate on the
engagement priority model rather than staying Low. Also subject to the
tenure floor in rule 6.

## c. Approaching retirement with planning opportunity, roughly 12 percent

Employed households within about two years of their planned retirement
age, with a planning_goals_with_plan_count that lags planning_goals_count,
and an employer plan that has not yet been addressed.

Expected model profile: planning opportunity model High or Positive,
engagement priority model Low to Moderate, asset movement model Low to
Moderate.

Driven by correlation rule 2. The rollover exception inside rule 2, where a
prior job change already resulted in a completed rollover, is what keeps
this cohort from overlapping entirely with held away rollover opportunity.

## d. Active RMD population, roughly 8 percent

Retired households past the age where a required minimum distribution
applies, taking scheduled withdrawals that should read as routine rather
than alarming.

Expected model profile: asset movement model Low to Moderate under normal
circumstances, engagement priority model Low, planning opportunity model
Low to Moderate if a plan refresh is due.

Driven by correlation rules 1 and 8. Rule 8 is the important one for this
cohort specifically, since without its exception handling, every RMD
withdrawal would otherwise look like an unexplained large outflow.

## e. Service friction, roughly 6 percent

Households with recent, unresolved, or poorly rated service interactions,
where the relationship has accumulated some distance as a result.

Expected model profile: engagement priority model High, planning
opportunity model Low, asset movement model Low to Moderate.

Driven by correlation rule 3. The fast resolution exception in that rule is
what keeps a single well handled service ticket from generating a false
signal here.

## f. Elevated asset movement signal, roughly 10 percent

Households with repeated large outflows in the recent past that do not
have an identified, benign explanation attached.

Expected model profile: asset movement model High, engagement priority
model Moderate to High, planning opportunity model Low to Moderate.

Driven by correlation rule 7. The transaction category exception in that
rule, and the RMD handling in rule 8, are both what keep this cohort
distinct from the RMD population and from a household simply funding a
known, large purchase.

## g. Held away rollover opportunity, roughly 8 percent

Households with a recent job change or retirement and a meaningful share
of investable assets still sitting in a held away 401k or IRA rather than
under active management.

Expected model profile: planning opportunity model High or Positive,
asset movement model Low to Moderate, engagement priority model Low.

Driven by correlation rule 10. The exception in that rule, where a
financial_plan_update already references the rollover, is the mechanism
that graduates a household out of this cohort and into healthy engaged
once the opportunity has been acted on.

## h. New relationships under 18 months, roughly 6 percent

Recently onboarded households that have not yet accumulated enough history
for the engagement priority or quiet loyal patterns to mean anything.

Expected model profile: engagement priority model Low to Moderate with
wider uncertainty than a tenured household, planning opportunity model
Moderate, since goals are commonly still being documented, asset movement
model Low.

Driven by correlation rule 6, which is the one rule in this set without an
exception, since it describes a structural limit on what the data can
support rather than a behavioral pattern that sometimes breaks.
