# Verification Checklist (detail reference)

Run this after any batch of UI changes, not just at the end of a session.
"Compiles" and "builds" are necessary, not sufficient — this repo has
repeatedly found real bugs (a wrong API response shape, an unreachable UI
step, a validation gap causing a raw 500) that only a live browser pass with
real backend calls surfaced.

- [ ] `tsc --noEmit` clean for the affected app(s) (`apps/web`, `apps/marketing`)
- [ ] Full production build clean — **stop any dev server bound to the same
      `.next` directory first**; a live dev server sharing `.next` with a
      production build has silently corrupted the build output in this repo
      before (`prerendering /_not-found` errors with no other symptom)
- [ ] `npm run guard:naming`, `npm run guard:copy`, `npm run guard:security`
      (and `npm run guard:licence` if anything near exit certificates/tracks
      changed) all clean
- [ ] Live browser pass: navigate to every changed page, read rendered DOM
      text (not just a screenshot — screenshots can show stale paint, and
      this repo's dev server has repeatedly served a stale cached render on
      identical-URL revisits within the same tab; change the query string or
      hard-reload to force a genuinely fresh navigation before concluding
      something is broken)
- [ ] Confirm loading/empty/error/success states all render correctly, not
      just the happy path — for any page hitting a real backend, actually
      trigger the error path (stop the backing service, or send an
      intentionally invalid value) and confirm the UI shows a real, mapped
      error rather than crashing or showing nothing
- [ ] For any action button (transition, submit, create), actually click it
      against a live backend and confirm the state update is real (re-fetch
      or inspect the DB row), not just that the button exists
- [ ] Confirm no app-originated console errors (browser extension noise, e.g.
      MetaMask connection errors, is expected and fine — app-originated
      errors are not)
- [ ] If any finding contradicts `docs/design-system.md`, update that file in
      the same change — it must never drift from the code
- [ ] If a new automated-decision surface was added, confirm it follows
      Section 4c's explainability pattern (a fetchable reason, wired into the
      UI) before calling it done
