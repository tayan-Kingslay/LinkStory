# LinkStory AT4 — mobile-first application

## Release rule
- All AT4 work stays on `at4-mobile-first-2026-12`.
- No production deployment, merge, or public test URL before owner approval.
- Existing production and backend data remain untouched during design and validation.

## Product direction
AT4 turns the installed LinkStory experience into a phone-first application, not a desktop website squeezed into a phone.

## Foundations
- Respect iOS status bar and safe areas (top, sides, and bottom).
- Keep the iPhone system status visible; never imitate the clock, signal, Wi-Fi, or battery inside the page.
- Ensure bottom navigation and sheets clear the home-indicator / safe-area region.
- Prevent iOS input auto-zoom by using at least 16px text in form controls.
- Keep touch targets and scrolling natural on phones.
- Preserve existing authentication, posts, comments, messages, manga, and backend behavior.

## Validation gates
1. Build and syntax checks.
2. Route-by-route mobile layout review.
3. iPhone 8 Plus Safari and installed-home-screen review.
4. Authentication, navigation, media, and forms regression checks.
5. Owner approval before any public preview or production promotion.
