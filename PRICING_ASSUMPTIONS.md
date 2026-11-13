# Pricing Assumptions

## v3.1 Input And Display Assumptions

These are InfracostIQ assumptions, not claims that Gartner published the values. The application uses a Gartner-aligned methodology for its on-prem model.

| Assumption | Value | Unit / Scope | Source | Effective date |
| --- | --- | --- | --- | --- |
| Annual presentation | 12 times the monthly total, no extra discount | Months/year | `frontend/app/page.tsx` | Unknown |
| Monthly compute hours | 730 | Hours/month | `backend/cloud_providers/catalog_pricing.py` | Unknown |
| Blank optional traffic/backup | 0 | GB/month, scenario-wide | `frontend/app/page.tsx` | v3.1 UI behavior |
| Blank optional instance count | 1 | Instances | `frontend/app/page.tsx` | v3.1 UI behavior |
| Legacy API network conversion | 324 | GB/month per sustained Mbps; legacy `network` field only | `backend/schemas.py` | Unknown |
| Hero preview prices | Illustrative only, not provider prices | USD/month, no region | `frontend/data/example-estimate.json` | Not applicable |

The v3.1 UI uses egress GB/month directly and has no Mbps option. The legacy 324 conversion is retained to avoid changing existing API clients; a future explicit Mbps option must follow the approved FRD's 328.5 conversion and display it.

Cloud compute, network, storage, backup, Kubernetes, and on-prem rates remain the v3.0 baseline; many are static reference values with unknown effective dates and are not verified regional list prices. The application must label missing region, source, and effective dates as unknown rather than assert price accuracy. Per-SKU commitments, regional pricing, and the complete generated assumption/source register are planned for later sprints.