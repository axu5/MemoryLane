# Memory Lane AI — Pencil Design Progress

## Overview

`Memory-Lane-design-draft.pen` contains the first high-fidelity mobile concept for Memory Lane AI — an iPhone-first React Native app for recording family stories, transforming them into AI-generated memory articles, and connecting those memories to people in a family tree.

The design covers the MVP core loop only:

> Record or upload audio → AI processes it → AI drafts a memory article → user reviews and approves → memory connects to the family tree.

All AI-generated content (articles, tags, people, relationships) is treated as a draft requiring user confirmation. AI suggests; the human curates.

---

## Design System

A dedicated design system frame establishes the app's visual language: warm cream backgrounds, deep forest green as the primary brand color, rounded cards, calm spacing, and editorial-style typography. The bottom navigation has three tabs: **Record**, **Memories**, and **Family Tree**.

---

## Screens Designed

### Record Flow
- **Record Home** — main entry point with recording/upload options and a "Needs Your Attention" section for pending tasks.
- **Missing Narrator** — handles recordings that need additional context before AI processing.
- **Prompt Selection** — optional guided prompts (Childhood, Family, Work, etc.) or free recording.
- **Active Recording** — minimal screen focused on the recording action with pause/stop/finish controls.
- **Add Recording Details** — optional metadata form (narrator, people, date, place, language) before AI processing.
- **Processing** — background processing status with step-by-step progress indicator.
- **Article Review** — full draft review screen where the user edits, confirms AI suggestions, and approves or saves as draft.

### Memories Flow
- **Memories Home** — searchable, filterable list of memory articles with multiple view modes.
- **Timeline View** — organizes memories by decade; supports approximate or unknown dates.
- **People View** — organizes memories by family member, distinguishing memories *told by* vs. *about* a person.
- **Themes View** — organizes memories by recurring topics (Childhood, Family traditions, Work, Places).
- **Memory Article Detail** — editorial reading layout for an approved memory article.
- **Edit Memory** — post-approval editing of article text, metadata, photos, and people links.

### Family Tree Flow
- **Family Tree Main** — compact visual tree with add/edit controls and a selected-person summary card.
- **Full-Screen Tree** — expanded canvas view with zoom controls.
- **AI Suggestions** — review screen for AI-detected possible family connections; no changes applied without user confirmation.
- **Add / Edit Person** — form for manual family member entry with relationship fields.
- **Person Profile** — family member profile enriched by linked memories, photos, and an AI-generated summary draft.

---

## Not Included in Current Design

Landing page, onboarding, account creation, subscription/payment flows, book ordering, multi-family management, detailed settings, external sharing, error states, and notification screens.

---

## Next Steps

Add onboarding, settings, and subscription/data policy screens, then build a clickable prototype flow linking all designed screens.
