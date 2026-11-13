# Changelog

## v3.1 - In Local Validation

### Changed

- Labeled the hero preview as an illustrative example and moved its sample amounts into configuration.
- Reduced the core calculator to CPU, RAM, and storage; moved optional controls under collapsed advanced options, added text-based numeric validation, and cleared stale estimates when inputs change.
- Added example placeholders for CPU, RAM, and storage without pre-populating values, and removed the decorative provider-card accent stripe.
- Labeled the annual view `Annual total (x12)` and corrected annual line-item scaling and multi-instance cost descriptions.
- Added direct network/database navigation, explicit monthly egress units, readable validation errors, visible price provenance, and precise sub-cent database unit prices.
- Made the existing dark-mode control accessible from navigation and corrected on-prem methodology attribution.

### Added

- Cookie-free aggregate analytics with a fixed event allowlist and no application-level collection of visitor identifiers, URLs, or IP addresses.
- Consent-based release-updates signup using a separately configured Resend Contacts key and segment.
- Backend privacy/consent tests, frontend quantity unit tests, expanded Playwright smoke tests, and a push/PR GitHub Actions workflow with a 67.34% backend coverage gate.

### Deployment Notes

- Release-updates signup requires a configured Contacts-capable `RESEND_CONTACTS_API_KEY` and `RESEND_SEGMENT_ID`; external delivery and production permissions have not yet been verified.
- Configure proxy/access-log privacy and signup abuse protections before deploying. Application analytics stores aggregates only, but web servers can independently log client IP addresses.
- The v3.0 legacy API `network` field retains its existing 324 GB/month-per-Mbps conversion for compatibility. The UI accepts GB/month and offers no Mbps option.