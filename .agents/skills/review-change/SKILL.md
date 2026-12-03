---
name: review-change
description: Independently review a proposed diff against its issue, requirements, security policy and checks. Use before merge; not for implementing fixes or reviewing unrelated files.
---
# Review change
Read acceptance criteria and actual diff against current base. Verify exact SHA and check results. Examine correctness, authorization, data exposure, price/availability consistency, regressions and scope. Flag protected files and missing evidence. Report findings with severity and paths, residual risks and verdict (pass, changes-required, protected). Do not edit the branch or approve your own implementation. Coordinator enforces verdict and CI independently.
