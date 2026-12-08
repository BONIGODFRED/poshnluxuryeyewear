<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Rules

- Keep prize-promotion date windows in `src/lib/letter-promotion.ts` and test their UTC boundaries; scope each campaign to an explicit year to avoid repeating an unapproved prize.
- Mount `LetterPromotion` only on the storefront and refresh its time window on focus/visibility changes; reveal no collected-answer autofill and keep notification delivery in-page rather than push.

- Keep installation manifest-only with stable root identity, scope and start URL; use local regular, maskable and Apple icons, and do not add an app-shell service worker unless offline use is explicitly requested, to prevent stale previews and catalogues.

- Apply owner-selected featured product ordering by stable product IDs in the storefront only; preserve catalogue order elsewhere and customer-selected sort modes.

- Centralize the Accra seasonal date rule in `src/lib/christmas.ts` and share presentation state through `ChristmasSeasonProvider`; the shop, cart, theme and Vanessa must switch together without a scheduled backend job.

- Serve spoken audio (the shop welcome greeting) as a recording committed under `src/assets` and synthesized once offline; never synthesize per visitor, because every playback would be billed and slow.
- Browsers block sound until the visitor touches the page, so audio that should start on arrival must try autoplay and fall back to starting on the first tap, and remember on the device once it has been heard so nobody is interrupted twice.
