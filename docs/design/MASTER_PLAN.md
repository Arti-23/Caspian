# Caspian Design Lab — Master Plan

## Objective and authority
Explore a new storefront foundation, not an incremental restyle. Preserve existing typography, palette, logo, business rules and technical architecture. REQUIREMENTS.md, AGENTS.md, AUTONOMY.md and repository protections remain authoritative. Read relevant ARCHITECTURE.md and DECISIONS.md sections. Resolve conflicts explicitly; never weaken approvals. Spanish UI, Argentina/ARS. No payment gateway, auth requirement, order persistence, production writes, deployment, external CMS, runtime AI or paid services. Use synthetic fixtures and approved assets; no secrets. Keep existing storefront intact. The current UI is a functional reference only.

## Scope
Create an isolated local-only Design Playground with seven independently navigable directions A, B, C, D, E, G, H; E is preferred and built first. See DESIGN_BRIEF.md for visual and UX requirements. Use shared fixture data and business logic, separate visual composition. No forced common page layouts. Use existing stack and styling, strict TS, appropriate primitives; no unnecessary dependencies or unrelated refactors. Use Our Place (https://fromourplace.com/) as conceptual inspiration, not pixel-for-pixel copy.

## Phases and authorization
Phase 1: foundations, seven complete representative prototypes (Home, PLP, representative PDP, mini cart, responsive, real sample interactions and motion), comparative review and documentation. Pilot checkpoint after E: stop for owner review of design and quota, then continue only on explicit approval. No checkpoints between other demos except required approvals, real blockers or resource constraints. Phase 1 does not require production-complete implementation of every advanced flow; document limitations. Visible controls must work or be omitted with documented scope. Each demo needs at least one visual refinement pass.
Phase 2: owner chooses about three proposals. Complete all UX capabilities in DESIGN_BRIEF; improve visual quality, mobile, accessibility and performance. Create new scoped issues only after owner selection and authorization. Stop before Phase 3.
Phase 3: owner selects final direction or combination. Consolidate into coherent design system and migration proposal. Actual production migration requires separate approval and is not part of this plan.

## Quality and deliverables
Seven local routes and comparison hub; shared fixture data; isolated/resettable cart; motion tokens; two design skills; rationale and reusable components per demo; screenshots if available; comparative scoring; actual validation results; known limitations and run instructions. Inspect rendered pages and interactions at 375, 390, 768, 1024, 1440 px where tooling permits. Review keyboard/focus, reduced motion, empty/loading/error states, overflow, image crop, stock, filters, navigation and cart. Run applicable lint/typecheck/unit/build under actual repo rules; independent review and CI mandatory before merge. Never claim unexecuted checks. Missing browser tooling is a disclosed limitation, not evidence of success. If a mandatory gate cannot run, keep issue blocked or pending review per existing policy.

## Evaluation rubric (1–10 each; weighted total /10)
Navigation/shopping usability 25%; identity/personality 20%; product presentation 15%; mobile 15%; composition/hierarchy 10%; interaction/motion 10%; consistency 5%. Mark unverified criteria as such; do not fabricate numerical precision. Owner chooses final design. No automatic selection or production replacement.
