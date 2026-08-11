/*
  No separate master prompt document with a field by field household schema
  was available when this file was authored. The baseline fields below were
  built from scratch using standard wealth management household record
  practice: identity, demographics, account and asset summary, activity, and
  planning, the way an advisor practice management system would lay out a
  single household row. The additions explicitly requested for this phase
  are folded in alongside that baseline rather than layered on top of it, so
  there is one coherent record rather than two schemas stitched together.

  Field names use the snake case convention already established for the
  generated dataset (see src/data/generated), since this type describes the
  shape of that data on disk as well as in memory.
*/

export type HouseholdSegment =
  | "Emerging"
  | "Established"
  | "Affluent"
  | "HighNetWorth"
  | "UltraHighNetWorth";

export type MaritalStatus = "Single" | "Married" | "Partnered" | "Widowed" | "Divorced";

export type EmploymentStatus = "Employed" | "SelfEmployed" | "Retired" | "NotEmployed";

export type RetirementStatus = "NotRetired" | "SemiRetired" | "Retired";

export type RiskTolerance = "Conservative" | "Moderate" | "Aggressive";

/*
  A coarse, non identifying geographic region rather than a city or zip
  code, so no household can be traced to a real place.
*/
export type Region = "Northeast" | "Southeast" | "Midwest" | "Southwest" | "West";

export type AccountType =
  | "TaxableIndividual"
  | "TaxableJoint"
  | "TraditionalIRA"
  | "RothIRA"
  | "Employer401k"
  | "Trust"
  | "EducationSavings";

/*
  Fields worth a second look from a model risk perspective, because they can
  stand in for a protected or sensitive characteristic even though none is
  collected directly. This array should never be empty for a generated
  household. It is how a reviewer sees the proxy variable posture of the
  dataset on day one, without reading every model file first.

  AgeProxy: age drives retirement status, RMD status, and months to
  retirement. It can also proxy for a protected age category.
  GeographyProxy: region can correlate with the demographic makeup of an
  area even though no address is stored.
  EmploymentStatusProxy: employment status can correlate with age and with
  disability status.
  MaritalStatusProxy: marital status can correlate with historical access
  to credit and account ownership patterns that are not evenly distributed.
  DependentsCountProxy: dependents count can correlate with family
  structure in ways that overlap with protected characteristics.
  DigitalEngagementProxy: digital engagement often correlates with age and
  with access to technology, not solely with relationship health.
  PortfolioConcentrationProxy: concentration_flag can trip simply because a
  household holds few accounts, most often in the Emerging segment, rather
  than from a genuinely concentrated position. See correlation rule 9 in
  docs/correlations.md.
  IncomeProxy: annual_income_estimate is a modeled figure, not a verified
  one, and income can itself correlate with protected characteristics.
*/
export type SensitivityFlag =
  | "AgeProxy"
  | "GeographyProxy"
  | "EmploymentStatusProxy"
  | "MaritalStatusProxy"
  | "DependentsCountProxy"
  | "DigitalEngagementProxy"
  | "PortfolioConcentrationProxy"
  | "IncomeProxy";

export interface Household {
  household_id: string;
  household_display_name: string;
  /*
    References a cohort described in docs/cohorts.md. This exists so the
    seed script output can be checked against the intended cohort mix, and
    so a reviewer can see why a given household looks the way it does.
  */
  cohort_id: string;

  primary_advisor_id: string;
  household_segment: HouseholdSegment;

  primary_client_age: number;
  secondary_client_age: number | null;
  primary_client_gender_neutral_salutation: string;
  marital_status: MaritalStatus;
  dependents_count: number;

  employment_status_primary: EmploymentStatus;
  employment_status_secondary: EmploymentStatus | null;
  retirement_status: RetirementStatus;
  planned_retirement_age: number | null;
  months_to_retirement_estimate: number | null;
  /*
    A modeled estimate, not a verified figure. Every household has some
    household income, whether from employment, a business, or retirement
    income, so this is never null.
  */
  annual_income_estimate: number;

  region: Region;
  onboarding_date: string;
  tenure_months: number;

  risk_tolerance: RiskTolerance;

  aum_total: number;
  number_of_accounts: number;
  account_types_held: AccountType[];
  concentration_flag: boolean;
  largest_position_percent_of_portfolio: number;

  held_away_401k_estimate: number;
  held_away_ira_estimate: number;
  held_away_brokerage_estimate: number;
  held_away_cash_estimate: number;

  planning_goals_count: number;
  planning_goals_with_plan_count: number;

  last_financial_review_date: string | null;
  days_since_last_meeting: number;
  meetings_last_12_months_count: number;
  days_since_last_contact_any_channel: number;

  open_service_tickets_last_90_days_count: number;
  service_tickets_last_90_days_count: number;
  negative_sentiment_flag: boolean;

  net_flows_ytd_amount: number;
  large_transactions_last_180_days_count: number;
  days_since_last_large_transaction: number | null;

  rmd_status: boolean;
  rmd_estimated_annual_amount: number | null;

  digital_engagement_score: number;
  job_change_recent_flag: boolean;
  life_event_recent_flag: boolean;

  sensitivity_flags: SensitivityFlag[];

  /*
    Set only on the small set of hand designed households used for guided
    demonstrations. Null for every procedurally generated household. The
    demo scenario selector looks households up by this tag, never by name.
  */
  demo_scenario_tag: string | null;
}
