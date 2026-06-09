# Promote "Research Tools" to a hero button

Single file: `src/components/outreach/ApproveCampusModal.tsx`.

## Move
- Remove the `<Sheet>...Research Tools...</Sheet>` block from the header `DialogTitle` row (lines ~275–354). Keep the `Auto-saved` indicator where it is.
- Re-mount the same `<Sheet>` immediately **after** the stepper (the `Course Details → Textbook Research → Approval` strip), wrapped in a centered container with generous top spacing (`mt-8`/`pt-2`, `flex justify-center`, `mb-2`).

## Restyle the trigger button
Replace the small outline button with a "powerful, fiery, glowing" CTA — still a `<Button>` so click/Sheet semantics are unchanged:

- Size: large (`h-11 px-7 text-sm font-semibold`), pill (`rounded-full`).
- Fill: warm fiery gradient — `bg-gradient-to-r from-orange-500 via-red-500 to-rose-600`, white text.
- Glow: layered shadow + ring — `shadow-[0_0_24px_-4px_rgba(244,63,94,0.65),0_0_48px_-12px_rgba(249,115,22,0.55)]`, hover boosts intensity.
- Animated ember halo: absolutely-positioned blurred sibling div with the same gradient, `blur-xl opacity-60 animate-pulse`, behind the button (wrapper `relative inline-block`).
- Icon: `Sparkles` (or keep `Search`) at `h-4 w-4`, with a subtle `drop-shadow`.
- Hover: `hover:brightness-110 hover:scale-[1.02] transition`.
- Keep `<SheetTrigger asChild>` so it remains the trigger.

No other behavior, content, props, or sheet content changes. Applies to both Step 1 (Course Details) and Step 2 (Textbook Research) because the header is shared.

## Out of scope
- Sheet contents.
- Stepper, table, footer buttons.
- New deps — pure Tailwind + existing lucide icons.
