# InfracostIQ v4.0 Functional Requirements

Status: approved scope for planning. The user-provided "InfracostIQ v4.0 Full-Stack Estimator - Master Build Prompt (Sprints v3.1 to v3.10)" is the source of truth for this version. The sprint implementation plan is in `docs/v4.0_PLAN.md`.

## Product And Scope

InfracostIQ estimates infrastructure costs across AWS, Azure, Google Cloud, Kubernetes, and on-premises. Starting from the v3.0 baseline, v4.0 fixes accuracy issues and delivers managed Kubernetes per cloud, on-prem TCO v2, a scenario assumptions/source register, exports, shareable links, and price-freshness monitoring.

The approved v4.0 scope supersedes the earlier Enterprise Edition plan. User accounts, SSO, RBAC, workspaces, audit logs, multi-tenancy, billing/subscriptions, IaC/Terraform parsing, and a public API product are outside v4.0 and move to v7.0-v10.0. Existing internal APIs and v3.0 features remain supported.

## Cross-Sprint Requirements

- A basic estimate requires no more than three inputs; advanced controls are collapsed. Support responsive layouts at 375, 768, and 1440 px, dark mode, and keyboard navigation.
- Every price displays its unit, region or applicable scope, source, and effective date. Prices come from catalog/config data or a price store, not hardcoded UI code.
- Use the exact wording "Gartner-aligned methodology". Default values are InfracostIQ assumptions with listed sources; do not claim Gartner published those values.
- Target estimates within 2% of comparable provider list prices. Validate equivalent region, unit, SKU, term, currency, workload, and effective date; identify unknown or unavailable prices rather than inventing them.
- Each feature receives backend pytest tests, frontend unit tests using the existing framework where available, and Playwright E2E coverage without lowering existing coverage. Keep existing features working, follow repository style, and keep secrets out of code.
- Update `CHANGELOG.md` after each sprint; update `PRICING_ASSUMPTIONS.md` whenever rates or assumptions change.

## Approved Sprint Scope

### v3.1 - FR-31-01 Live-Site Corrections

- Annual total is 12 times monthly with no generic discount. Commitment discounts come from applicable pricing models only.
- Use `Egress GB/month` consistently. If a Mbps option remains, convert 1 sustained Mbps to 328.5 GB/month and display the conversion.
- Label the static Quick Estimate Preview as an example or calculate it from the same inputs.
- Add Playwright smoke coverage for home, AWS/Azure/GCP estimates, database and network views, 375 px mobile, and dark mode; run it on every push and PR in GitHub Actions.
- Add cookie-free, privacy-friendly analytics with no PII and a release-updates email signup. Signup email addresses are personal data and need a separate consent, security, and retention policy; do not send them to analytics.
- Acceptance: no generic annual discount, end-to-end network units agree, preview is labeled, and CI smoke tests pass.

### v3.2 - FR-32-01 Per-SKU Commitment Pricing

- Replace fixed discounts with provider-catalog prices: AWS Reserved Instances and Compute Savings Plans, 1/3 years and No/Partial/All Upfront; Azure Reservations and Azure Savings Plan, 1/3 years; GCP Committed Use Discounts, 1/3 years.
- Spot/preemptible prices are indicative and show a price timestamp. Extend sync and catalog schemas.
- Acceptance: savings are calculated from catalog rates, term and payment option are visible, and each provider has unit tests.

### v3.3 - FR-33-01 Regions And Smart Matcher

- Add region selectors with defaults AWS `us-east-1`, Azure East US, and GCP `us-central1`; region changes select applicable prices.
- Provide consistent RAM:CPU-based smart matching across all three clouds, with availability and capacity validation.
- Acceptance: changing region changes the applicable price, and matcher/region tests cover all three clouds.

### v3.4 - FR-34-01 Managed Kubernetes

- Add EKS cluster-hour standard/extended support, AKS Free/Standard/Premium tiers, and GKE Standard cluster fee/Autopilot per-pod pricing/free-tier credit.
- Model node pools with instance type, count, OS disk type/size, reusing compute catalogs where applicable.
- Acceptance: provider control plane, nodes, and disks are itemized; free and paid tiers are explained in tooltips.

### v3.5 - FR-35-01 On-Prem TCO v2

- Itemize editable server hardware and 3-/5-year amortization, storage hardware, rack/colocation, server power (`kW * $/kWh * 730 hours`), PUE (default 1.4), network gear, software/licenses, staffing (FTE * loaded salary, default $120,000/year), and annual hardware maintenance percentage.
- Acceptance: total reconciles to itemized lines and every input shows its default and source.

### v3.6 - FR-36-01 Assumptions And Sources

- Centralize all overheads in one JSON or YAML config. Each entry has `id`, `value`, `unit`, `rationale`, `source`, `last_reviewed`, and `enabled`.
- Add a per-scenario panel to view, toggle, and edit assumptions. Generate `PRICING_ASSUMPTIONS.md` and `SOURCE_REGISTER.md` from the configuration in CI.
- Acceptance: toggles update totals instantly and CI generates the registers.

### v3.7 - FR-37-01 FOCUS-Style Exports

- Provide PDF summary, chart, breakdown, assumptions, and price dates, plus CSV and XLSX.
- Where applicable use `ProviderName`, `RegionId`, `ServiceName`, `ServiceCategory`, `SkuId`, `PricingUnit`, `PricingQuantity`, `ListUnitPrice`, `ListCost`, `BillingCurrency`, and `ChargePeriodStart`; add `ScenarioName`, `Component`, and `AssumptionsApplied`.
- Acceptance: one-click export works for every scenario, CSV/XLSX open in Excel, and PDF renders accurately.

### v3.8 - FR-38-01 Shareable Estimate Link

- Encode all inputs in a compressed URL parameter; use no login and no server storage. Opening a link restores inputs and recalculates.
- Add Copy link and an Open Graph preview image for LinkedIn.
- Acceptance: links reproduce the same totals and typical links stay under 2,000 characters. Same totals require unchanged price and assumption inputs; detect and clearly explain differences when prices change rather than promising historical reproducibility.

### v3.9 - FR-39-01 Price Freshness And Monitoring

- Display last-sync freshness per provider and warn when data is older than 24 hours. Alert on sync failures by email or Teams/Slack webhook configured via environment variables within 30 minutes.
- Add and document `/health` and `/pricing/status`.
- Acceptance: provider badges are visible, simulated failure triggers an alert, and both endpoints are documented.

### v3.10 - Hardening

- No new features. Fix open defects; run a WCAG 2.2 AA axe scan and remediate findings; benchmark 100 concurrent users with p95 response below 2 seconds.
- Produce `ACCURACY_REPORT_v4.0.md` comparing 10 equivalent scenarios with AWS, Azure, and Google pricing calculators, including percentage differences and the 2% target.
- Update `PROJECT_SUMMARY.md`, `DEPLOYMENT_GUIDE.md`, `TEST_COVERAGE_REPORT.md`, `V4.0_COMPLETION_SUMMARY.md`, `CHANGELOG.md`, and `RELEASE_NOTES_v4.0.md`.
- Acceptance: tests pass, accessibility findings are addressed, the benchmark and accuracy report have evidence, and release documentation is complete.

## v4.0 Go-Live Gate

Release only after all v3.1 live-site findings are closed, managed Kubernetes and on-prem TCO v2 are live and validated, exports pass for every scenario type, the 100-concurrent-user benchmark demonstrates p95 below 2 seconds, 10 sample estimates are within 2% of comparable vendor calculators, and the WCAG 2.2 AA scan passes. Record pass/fail evidence for each gate.

## Roadmap v5.0 to v10.0

- **v5.0:** Architecture Builder.
- **v6.0:** AI & GPU Cost.
- **v7.0:** Developer & IaC.
- **v8.0:** Team & Enterprise.
- **v9.0:** FinOps Intelligence + paid beta.
- **v10.0:** Subscription SaaS launch.

## Delivery Procedure

Work one sprint at a time in order, on `feature/FR-3X-01-<short-name>`; use `release/v4.0` for v3.10. For each sprint implement and test backend/frontend/E2E, run all tests, update the changelog and plan, update pricing assumptions when needed, and present a commit message and PR description. Stop and wait for "next" before the following sprint.

After v3.10, report go-live evidence, provide commands for merging `develop` to `main` and creating/pushing annotated tag `v4.0`, and draft a LinkedIn launch post under 1,300 characters with one real estimate, 3-5 hashtags, a CTA, and a five-slide carousel outline. Do not execute a production release without separate authorization.