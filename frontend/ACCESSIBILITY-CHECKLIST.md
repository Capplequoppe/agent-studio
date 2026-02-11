# Accessibility Audit Checklist

Use this checklist when auditing new components or features for accessibility.

## Keyboard Navigation

- [ ] All interactive elements reachable via `Tab`
- [ ] Tab order is logical (matches visual flow)
- [ ] `Enter` activates buttons and links
- [ ] `Space` activates buttons
- [ ] `Escape` closes modals/dialogs
- [ ] Focus trap works in modals (Tab cycles within modal)
- [ ] No keyboard traps (can always escape)
- [ ] Custom widgets support arrow keys (where appropriate)

## Focus Management

- [ ] Focus indicators visible on all elements
- [ ] Focus indicators have sufficient contrast (3:1 minimum)
- [ ] Focus returns to trigger after modal close
- [ ] Focus moves to first element when modal opens
- [ ] Skip to content link works (Tab on page load)
- [ ] Focus indicator not removed with CSS (`outline: none` without replacement)

## ARIA Attributes

- [ ] All icon buttons have `aria-label`
- [ ] Form inputs have associated labels (`<label for="...">`)
- [ ] Error messages use `role="alert"` or `aria-live="assertive"`
- [ ] Status updates use `aria-live="polite"`
- [ ] Modals use `role="dialog"` (or Headless UI Dialog)
- [ ] Loading states announced with `aria-busy` or live region
- [ ] Disabled buttons have `disabled` attribute (not just `aria-disabled`)
- [ ] Required fields have `required` and `aria-required="true"`
- [ ] Invalid fields have `aria-invalid="true"`
- [ ] Error messages linked with `aria-describedby`

## Semantic HTML

- [ ] Use `<button>` for actions, `<a>` for navigation
- [ ] Proper heading hierarchy (h1 → h2 → h3, no skipping)
- [ ] Only one `<h1>` per page
- [ ] Use `<nav>` for navigation sections
- [ ] Use `<main>` for primary content
- [ ] Use `<header>` for page/section headers
- [ ] Use `<footer>` for page/section footers
- [ ] Use `<article>` for self-contained content
- [ ] Use `<section>` for thematic grouping
- [ ] Use `<ul>`/`<ol>` for lists
- [ ] Use `<table>` for tabular data (not layout)
- [ ] Use `<form>` for forms

## Forms

- [ ] All inputs have associated labels
- [ ] Labels use `for` attribute matching input `id`
- [ ] Required fields marked with `required` attribute
- [ ] Required fields indicated visually (asterisk, "required" text)
- [ ] Error messages displayed near inputs
- [ ] Error messages announced to screen readers
- [ ] Validation errors clear and actionable
- [ ] Submit button has explicit type (`type="submit"`)
- [ ] Cancel/secondary buttons have `type="button"`
- [ ] Fieldsets group related inputs (with legend)

## Color & Contrast

- [ ] Text contrast ratio ≥ 4.5:1 (normal text)
- [ ] Text contrast ratio ≥ 3:1 (large text: 18pt+ or 14pt+ bold)
- [ ] UI component contrast ratio ≥ 3:1 (buttons, borders, icons)
- [ ] Focus indicator contrast ratio ≥ 3:1
- [ ] Information not conveyed by color alone
- [ ] Links distinguishable from surrounding text (not just by color)

## Screen Reader Support

- [ ] Alt text on all images (or `alt=""` if decorative)
- [ ] Decorative icons have `aria-hidden="true"`
- [ ] Icon buttons have text alternative (`aria-label`)
- [ ] Dynamic content announced (via live regions or announcements utility)
- [ ] Page title updates when navigation occurs
- [ ] Status messages announced politely
- [ ] Error messages announced assertively
- [ ] Loading states announced
- [ ] Screen reader only text uses `.sr-only` class

## Mobile & Touch

- [ ] Touch targets ≥ 44x44px (WCAG 2.1 Level AAA: 44px, Level AA: 24px)
- [ ] Adequate spacing between touch targets (8px minimum)
- [ ] Pinch-to-zoom not disabled
- [ ] Content doesn't require horizontal scrolling (except data tables)
- [ ] Forms work well on mobile (appropriate input types)
- [ ] Modals work on mobile (full-screen on small viewports)

## Images & Media

- [ ] Images have alt text describing content/function
- [ ] Decorative images have empty alt (`alt=""`)
- [ ] Complex images have long descriptions (via `aria-describedby`)
- [ ] Video has captions
- [ ] Audio has transcripts
- [ ] Animations can be paused
- [ ] No auto-playing audio/video (or user can pause)

## Links & Buttons

- [ ] Link text descriptive ("Learn more about accessibility", not "Click here")
- [ ] Links that open new tabs/windows indicated (`target="_blank"` with text/icon)
- [ ] External links indicated (icon or text)
- [ ] Links have `:hover`, `:focus`, and `:active` states
- [ ] Buttons have explicit `type` attribute
- [ ] Buttons don't navigate (use links for navigation)
- [ ] Links don't trigger actions (use buttons for actions)

## Tables

- [ ] Table has `<caption>` describing purpose
- [ ] Header cells use `<th>` with `scope` attribute
- [ ] Data cells use `<td>`
- [ ] Complex tables have `id`/`headers` associations
- [ ] Responsive tables don't break on mobile

## Modals & Dialogs

- [ ] Modal has `role="dialog"` (or uses Headless UI Dialog)
- [ ] Modal has accessible name (`aria-labelledby`)
- [ ] Focus moves to modal when opened
- [ ] Focus trapped within modal (Tab cycles within)
- [ ] Escape key closes modal
- [ ] Focus returns to trigger when closed
- [ ] Background content inert (not tabbable)
- [ ] Close button clearly visible and labeled

## Testing Tools

### Browser Extensions
- [ ] Tested with axe DevTools
- [ ] Tested with WAVE
- [ ] Tested with Lighthouse (score ≥ 90)

### Keyboard Testing
- [ ] Tested with keyboard only (no mouse)
- [ ] Tab order verified
- [ ] Focus indicators verified
- [ ] Shortcuts tested

### Screen Reader Testing
- [ ] Tested with NVDA (Windows)
- [ ] Tested with VoiceOver (macOS)
- [ ] Tested with JAWS (Windows, if available)
- [ ] Announcements verified
- [ ] Labels verified

### Mobile Testing
- [ ] Tested on iOS Safari
- [ ] Tested on Android Chrome
- [ ] Touch targets verified
- [ ] Zoom verified

### Color Testing
- [ ] Contrast ratios checked (WebAIM Contrast Checker)
- [ ] Tested with color blindness simulator
- [ ] Information not relying on color verified

## Automated Tests

- [ ] Component unit tests include accessibility checks
- [ ] Integration tests include keyboard navigation
- [ ] Lighthouse CI configured and passing
- [ ] axe-core integrated in test suite (if using)

## Documentation

- [ ] Component docs include accessibility notes
- [ ] Props include ARIA attributes where appropriate
- [ ] Keyboard shortcuts documented
- [ ] Screen reader behavior documented

## Common Mistakes to Avoid

❌ **Don't**:
- Remove focus outlines without replacement
- Use `<div>` or `<span>` as buttons/links
- Use `onClick` on non-interactive elements
- Skip heading levels (h1 → h3)
- Use `placeholder` as label replacement
- Use `<br>` for spacing (use CSS)
- Use tables for layout
- Disable zoom (`user-scalable=no`)
- Auto-play audio/video
- Use color alone to convey information
- Use non-descriptive link text ("Click here", "Read more")
- Put important content in tooltips

✅ **Do**:
- Use semantic HTML elements
- Provide text alternatives for non-text content
- Ensure keyboard accessibility
- Provide visible focus indicators
- Use ARIA when semantic HTML isn't enough
- Test with real assistive technologies
- Follow WCAG 2.1 guidelines
- Consider diverse user needs

## Resources

- [WCAG 2.1 Quick Reference](https://www.w3.org/WAI/WCAG21/quickref/)
- [MDN Accessibility](https://developer.mozilla.org/en-US/docs/Web/Accessibility)
- [The A11Y Project](https://www.a11yproject.com/)
- [WebAIM](https://webaim.org/)
- [Inclusive Components](https://inclusive-components.design/)
- [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/)

## Sign-off

- [ ] Keyboard navigation verified
- [ ] Screen reader tested
- [ ] Lighthouse score ≥ 90
- [ ] Color contrast verified
- [ ] Mobile tested
- [ ] Automated tests passing
- [ ] Documentation updated
- [ ] Ready for production ✅
