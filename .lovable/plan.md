## Changes to CEQ Mark Core (`src/pages/ceq/CeqChapter.tsx`)

### 1. Show the textbook topic descriptor
Each row currently shows just `source_number` (e.g. `Ex 12-14`). Add the short descriptor that lives in `teaching_assets.problem_title` (e.g. "Using the Cash account to determine cash flows").

Row format:
```
[★]  Ex 12-14  ·  Using the Cash account to determine cash flows   [screenshot icon] [preview icon]
```

- Muted color for the title text so the source number stays scannable.
- Truncate with `line-clamp-1` on narrow widths; show full on hover via `title=`.
- Include `problem_title` in the existing `fetchAssets` select in `src/ceq/store.ts` (and the `TeachingAsset` type in `src/ceq/types.ts`).

### 2. New "Preview problem" icon (per row)
Add a second icon button next to the textbook-screenshot icon, using lucide `Eye` (or `Maximize2`). Clicking it opens a shadcn `Dialog` that embeds the existing Practice Problem Helper view for that asset.

- Reuse the already-built student practice console at `/solutions/:assetCode` by rendering it inside the modal via `<iframe src={`/solutions/${asset.asset_name}`} />`.
- Modal size: `max-w-5xl`, height `85vh`, iframe fills it.
- Icon is always enabled (every asset has a practice view), unlike the screenshot icon which is conditional on `solution_screenshot_url`.
- Tooltip: "Preview in helper console".

### Icons summary on each row
| Icon | Library | Action |
|---|---|---|
| Star (filled when core) | lucide `Star` | toggle core |
| Image | lucide `Image` | textbook screenshot modal (only if `solution_screenshot_url`) |
| Eye | lucide `Eye` | preview problem in helper console modal (always) |

### Files touched
- `src/pages/ceq/CeqChapter.tsx` — row UI, new preview Dialog
- `src/ceq/store.ts` — include `problem_title` in select
- `src/ceq/types.ts` — add `problem_title?: string`

No DB schema changes, no backend changes.