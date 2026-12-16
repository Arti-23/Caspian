---
name: ui-motion
description: Apply when building or changing interactive UI whose opening, closing, loading, selection, or feedback states affect motion. Skip content-only edits, styling without interaction changes, and server-only work.
---

# UI Motion

1. Read the component, its callers and the [motion guidelines](../../../docs/design/README.md#ui-motion-and-interaction). Identify the states the interaction actually uses and how users enter, leave and interrupt them.
2. Reuse the shared primitive, duration and easing. Prefer CSS transitions on explicit properties and preserve the layout during loading and media changes.
3. Update state, feedback and accessibility attributes on interaction. Keep keyboard operation, focus placement and focus return available during transitions. If a component must stay mounted for its exit, clear stale actions and ignore obsolete async results.
4. Honor `prefers-reduced-motion`. Keep labels, focus indicators, selected state and feedback available with reduced motion.
5. Verify applicable states in existing Storybook stories or the local app with pointer, touch and keyboard. Include rapid toggles or dismissal while loading when relevant. Report observed states and any browser checks still pending.
