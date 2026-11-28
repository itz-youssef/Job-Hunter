# Core job-family dictionary

Canonical taxonomy: `dist/assets/secretj-job-family-dictionary.js`. All 41 existing preference IDs (40 occupational families plus Other), labels, legacy title patterns, and software-parent relationships are retained. 492 manually curated occupational title entries. Preferences, matching, server qualification, catalog publisher, and research share the same IDs. No database migration or paid AI calls.

Curated exact titles use an indexed dictionary lookup, precomputed with existing multi-family compatibility tags. Normalized title matching extends formerly unknown titles. For unlisted variants, existing known title results and ordering remain unchanged through the legacy compatibility guard. Keep this guard until a labeled accuracy/coverage evaluation demonstrates no regression. Catalog regression verifies structural parity for known titles, not real-world semantic accuracy. Existing Other selections can narrow when a formerly unknown title becomes explicitly classified. Shadow research is not activated and original research records are not modified. New research rules require independent evidence and validation before integration.

Cache fingerprints include dictionary data and matcher functions; publisher runs on dictionary changes; incompatible cached facts fail closed to existing fallback paths.
