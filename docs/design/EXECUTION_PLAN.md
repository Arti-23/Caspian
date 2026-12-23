# Execution plan — Phase 1

Canonical queue: `issues/manifest.json` and corresponding markdown bodies. IDs are stable local keys. Execute in ascending order where dependencies allow; no concurrent workers. Pilot DL-01 through DL-07 only; stop after E until owner explicitly approves full continuation. If pilot blocked, do not begin other creative tasks. Remaining six demos Astra High; comparative review Astra Ultra. Infrastructure and quality Sol. The orchestrator stays Sol Medium. Phase 2/3 not authorized by this queue.

| ID | Task | Agent | Model / reasoning | Dependencies |
|---|---|---|---|---|
| DL-01 | Inspeccionar arquitectura y foundations | frontend_medium | gpt-6.2-sol / medium | — |
| DL-02 | Design Playground y routing | frontend_high | gpt-6.2-sol / high | DL-01 |
| DL-03 | Fixtures y lógica compartida | frontend_medium | gpt-6.2-sol / medium | DL-01, DL-02 |
| DL-04 | Motion System foundations | frontend_high | gpt-6.2-sol / high | DL-01, DL-02 |
| DL-05 | Skill ui-motion | frontend_medium | gpt-6.2-sol / medium | DL-04 |
| DL-06 | Skill storefront-ux-ui | frontend_medium | gpt-6.2-sol / medium | DL-01, DL-03 |
| DL-07 | Demo E — Playful Minimal | creative_ultra | gpt-6.3-astra / ultra | DL-02, DL-03, DL-04, DL-05, DL-06 |
| DL-08 | Demo A — Warm Editorial | creative_high | gpt-6.3-astra / high | DL-02, DL-03, DL-04, DL-05, DL-06, DL-07 |
| DL-09 | Demo B — Lifestyle Storytelling | creative_high | gpt-6.3-astra / high | DL-02, DL-03, DL-04, DL-05, DL-06, DL-07 |
| DL-10 | Demo C — Playful Bento | creative_high | gpt-6.3-astra / high | DL-02, DL-03, DL-04, DL-05, DL-06, DL-07 |
| DL-11 | Demo D — Artisan Gallery | creative_high | gpt-6.3-astra / high | DL-02, DL-03, DL-04, DL-05, DL-06, DL-07 |
| DL-12 | Demo G — Curated Collections | creative_high | gpt-6.3-astra / high | DL-02, DL-03, DL-04, DL-05, DL-06, DL-07 |
| DL-13 | Demo H — Interactive Boutique | creative_high | gpt-6.3-astra / high | DL-02, DL-03, DL-04, DL-05, DL-06, DL-07 |
| DL-14 | Revisión funcional de las siete demos | quality_reviewer | gpt-6.2-sol / medium | DL-07, DL-08, DL-09, DL-10, DL-11, DL-12, DL-13 |
| DL-15 | Responsive y accesibilidad | frontend_high | gpt-6.2-sol / high | DL-07, DL-08, DL-09, DL-10, DL-11, DL-12, DL-13 |
| DL-16 | Revisión Motion Design | frontend_high | gpt-6.2-sol / high | DL-07, DL-08, DL-09, DL-10, DL-11, DL-12, DL-13 |
| DL-17 | Revisión visual comparativa | creative_ultra | gpt-6.3-astra / ultra | DL-07, DL-08, DL-09, DL-10, DL-11, DL-12, DL-13 |
| DL-18 | Correcciones de hallazgos | frontend_high | gpt-6.2-sol / high | DL-14, DL-15, DL-16, DL-17 |
| DL-19 | Completar hub comparativo | frontend_medium | gpt-6.2-sol / medium | DL-18 |
| DL-20 | Resultados y cierre Phase 1 | frontend_medium | gpt-6.2-sol / medium | DL-18, DL-19 |

Each implementation issue requires independent review per existing rules. Local completion never implies permission to merge. For review-only issues use read-only instructions even if role can edit. A quota error stops the run; resume after owner action. See ORCHESTRATOR.md.
