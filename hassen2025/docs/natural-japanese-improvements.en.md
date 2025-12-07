# Natural Japanese Tone Improvements (English Summary)

## Overview (18 Oct 2025)
Initiatives to keep copywriting natural and customer-friendly across Japanese and English deliverables.

## 1. Product Reading Library
- Created `docs/product-readings.md` and its English companion to collect tasting vocabulary.
- Tagline-style phrases are grouped by label so staff can quote them consistently.
- New releases should be added as soon as draft copy is approved.

## 2. Keyword Mapping for Search
- `lib/server/knowledge.ts` now contains curated keyword arrays (e.g., “juicy nama”, “crisp dry”).
- These terms align with call-to-action copy used in campaigns and chatbot prompts.
- Keep the list short and precise to avoid noisy matches.

## 3. Copy Formatting Rules
- Avoid Markdown bolding within snippets; keep sentences natural and compact.
- Remove auto-generated intros/outros that sounded robotic and replace with warm, conversational phrases.
- When summarising knowledge, prefer simple lists over raw HTML so chat responses stay clean.

## 4. FAQ Update Guidelines
- Lead with positive phrasing before explaining constraints or allocation limits.
- Add cross-sell pointers (e.g., suggest sweets when promoting gifts).
- Ensure kana that may be difficult for overseas staff is annotated or given in romaji inside tooltips.

## 5. Review & Publishing Flow
- Draft → peer review → tone check → localisation pass → final approval.
- Keep translators in the loop when new technical terms (yeast names, tank numbers) appear.
- Store canonical copy in the knowledge base so the chatbot reflects the most up-to-date tone.
