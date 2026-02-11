# Mobile Responsive Patterns - Quick Reference

## Overview
This document provides reusable patterns for implementing mobile responsive layouts in the Planning UI. All patterns follow WCAG 2.5.5 touch target guidelines (44x44px minimum) and mobile-first design principles.

## Touch-Friendly Interactive Elements

### Buttons
```tsx
// Always use min-h-[44px] for touch targets
<button className="min-h-[44px] px-4 py-2 bg-blue-600 text-white rounded-md">
  Save
</button>

// Links styled as buttons
<Link
  to="/create"
  className="min-h-[44px] px-4 py-2 bg-blue-600 text-white rounded-md flex items-center justify-center"
>
  Create New
</Link>
```

### Icon Buttons
```tsx
// Icon-only buttons need explicit min-width
<button
  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md"
  aria-label="Close"
>
  <XIcon className="w-5 h-5" />
</button>
```

### Form Inputs
```tsx
// Inputs automatically meet touch target with py-2
<input
  className="min-h-[44px] w-full px-4 py-2 border rounded-md"
  type="text"
/>

// Select dropdowns
<select className="min-h-[44px] px-3 py-2 border rounded-md">
  <option>Option 1</option>
</select>
```

## Responsive Layout Patterns

### Stacked Mobile, Horizontal Desktop
```tsx
// Action buttons
<div className="flex flex-col sm:flex-row gap-2">
  <button>Edit</button>
  <button>Delete</button>
</div>

// Header with title and actions
<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
  <h1>Page Title</h1>
  <div className="flex gap-2">
    <button>Action 1</button>
    <button>Action 2</button>
  </div>
</div>
```

### Grid Layouts
```tsx
// Plans grid: 1 column → 2 → 3
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  {items.map(item => <Card key={item.id} />)}
</div>

// Stats grid: 2 columns → 3 → 6
<div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
  {stats.map(stat => <StatCard key={stat.label} />)}
</div>

// Form fields: Always full-width on mobile
<div className="grid grid-cols-1 gap-4">
  <input />
  <input />
</div>
```

### Horizontal Scrolling
```tsx
// Tab navigation with hidden scrollbar
<nav className="flex gap-4 overflow-x-auto scrollbar-hide">
  {tabs.map(tab => (
    <NavLink
      key={tab.id}
      className="flex items-center gap-2 py-3 px-1 border-b-2 whitespace-nowrap min-h-[44px]"
    >
      <Icon />
      <span className="hidden sm:inline">{tab.label}</span>
    </NavLink>
  ))}
</nav>

// Kanban board
<div className="overflow-x-auto overflow-y-auto flex-1">
  <div className="flex gap-4 min-w-max h-full p-4">
    {columns.map(col => <KanbanColumn key={col.id} />)}
  </div>
</div>
```

### Full-Bleed Scrolling (Edge-to-Edge)
```tsx
// Break out of container padding on mobile
<div className="-mx-4 px-4 md:mx-0 md:px-0">
  <div className="overflow-x-auto scrollbar-hide">
    {/* Horizontally scrolling content */}
  </div>
</div>
```

## Modal Patterns

### Full-Screen Mobile, Constrained Desktop
```tsx
// Modal container
<div className="fixed inset-0 overflow-y-auto">
  <div className="flex min-h-full items-center justify-center md:p-4">
    {/* Modal panel */}
    <div className="w-full h-full md:h-auto md:w-auto md:max-w-lg md:rounded-lg bg-white">
      {/* Sticky header on mobile */}
      <div className="px-4 py-3 md:px-6 md:py-4 border-b sticky top-0 bg-white z-10">
        <h2 className="text-base md:text-lg">Modal Title</h2>
      </div>

      {/* Scrollable body */}
      <div className="px-4 py-4 md:px-6 md:py-4 overflow-y-auto flex-1">
        {children}
      </div>

      {/* Sticky footer on mobile */}
      <div className="px-4 py-3 md:px-6 md:py-4 border-t sticky bottom-0 bg-gray-50">
        <button>Save</button>
      </div>
    </div>
  </div>
</div>
```

## Responsive Typography

### Headings
```tsx
// Page title
<h1 className="text-2xl sm:text-3xl font-bold">Page Title</h1>

// Section title
<h2 className="text-xl sm:text-2xl font-bold">Section Title</h2>

// Card title
<h3 className="text-lg sm:text-xl font-semibold">Card Title</h3>
```

### Body Text
```tsx
// Default body text (16px = 1rem, same on all screens)
<p className="text-base">Body text</p>

// Small text
<p className="text-xs sm:text-sm text-gray-600">Helper text</p>
```

## Responsive Spacing

### Container Padding
```tsx
// Page container
<div className="container mx-auto px-4 py-8">
  {/* Content */}
</div>

// Card padding
<div className="p-4 md:p-6 border rounded-lg">
  {/* Content */}
</div>
```

### Gaps
```tsx
// Button groups
<div className="flex gap-2">  {/* 8px gap (consistent) */}

// Grid gaps
<div className="grid grid-cols-2 gap-3 sm:gap-4">  {/* 12px → 16px */}

// Section spacing
<div className="space-y-4 sm:space-y-6">  {/* 16px → 24px */}
```

## Card vs Table Toggle Pattern

### Media Query Hook
```tsx
import { useMediaQuery } from '@/hooks/useMediaQuery';

function WorkItemsList({ items }) {
  const isMobile = useMediaQuery('(max-width: 767px)');

  return isMobile ? (
    // Card view for mobile
    <div className="space-y-2">
      {items.map(item => (
        <WorkItemCard key={item.id} item={item} />
      ))}
    </div>
  ) : (
    // Table view for desktop
    <table className="w-full">
      <thead>...</thead>
      <tbody>
        {items.map(item => (
          <tr key={item.id}>...</tr>
        ))}
      </tbody>
    </table>
  );
}
```

### Horizontal Scroll Table (Alternative)
```tsx
// Wrap table in horizontal scroll container
<div className="overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
  <table className="w-full min-w-[600px]">
    {/* Table content */}
  </table>
</div>
```

## Form Patterns

### Responsive Form Layout
```tsx
// Stack labels and inputs on mobile
<div className="space-y-4">
  <div className="flex flex-col gap-1">
    <label htmlFor="title" className="text-sm font-medium">
      Title
    </label>
    <input
      id="title"
      className="min-h-[44px] w-full px-4 py-2 border rounded-md"
    />
  </div>

  <div className="flex flex-col gap-1">
    <label htmlFor="description" className="text-sm font-medium">
      Description
    </label>
    <textarea
      id="description"
      className="min-h-[88px] w-full px-4 py-2 border rounded-md"
      rows={4}
    />
  </div>

  {/* Form actions */}
  <div className="flex flex-col sm:flex-row gap-2 sm:justify-end">
    <button className="min-h-[44px] px-4 py-2 border rounded-md">
      Cancel
    </button>
    <button className="min-h-[44px] px-4 py-2 bg-blue-600 text-white rounded-md">
      Save
    </button>
  </div>
</div>
```

### Inline Form Fields (Mobile Full-Width)
```tsx
// Desktop: Label + Input inline, Mobile: Stacked
<div className="flex flex-col sm:flex-row sm:items-center gap-2">
  <label htmlFor="sort" className="text-sm whitespace-nowrap">
    Sort by:
  </label>
  <select
    id="sort"
    className="min-h-[44px] flex-1 sm:flex-none px-3 py-2 border rounded-md"
  >
    <option>Option 1</option>
  </select>
</div>
```

## Visibility Utilities

### Show/Hide Based on Breakpoint
```tsx
// Hide on mobile, show on desktop
<div className="hidden md:block">
  Desktop-only content
</div>

// Show on mobile, hide on desktop
<div className="block md:hidden">
  Mobile-only content
</div>

// Show icon only on mobile, label on desktop
<button className="flex items-center gap-2">
  <Icon className="w-5 h-5" />
  <span className="hidden sm:inline">Button Label</span>
</button>
```

## CSS Utilities

### Hide Scrollbar
```css
/* In index.css */
.scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.scrollbar-hide::-webkit-scrollbar {
  display: none;
}
```

```tsx
// Usage
<div className="overflow-x-auto scrollbar-hide">
  {/* Horizontally scrolling content */}
</div>
```

## Testing Checklist

### Manual Testing
1. ✅ Test at 375px (iPhone SE) - smallest common viewport
2. ✅ Test at 768px (iPad) - tablet breakpoint
3. ✅ Test at 1920px (desktop) - large desktop
4. ✅ Check for horizontal overflow (should never scroll horizontally)
5. ✅ Verify touch targets ≥44x44px (inspect element, check computed height/width)
6. ✅ Test forms on mobile (keyboard opens, inputs visible)
7. ✅ Test modals on mobile (full-screen, scrollable)
8. ✅ Test navigation (tabs scroll, buttons accessible)

### Browser DevTools
```
1. Open Chrome DevTools (F12)
2. Click device toolbar icon (Ctrl+Shift+M)
3. Select "Responsive" or specific device
4. Set viewport to 375px width
5. Test all pages
6. Increase to 768px, test again
7. Increase to 1920px, test again
```

### Lighthouse Mobile Audit
```
1. Open Chrome DevTools
2. Go to Lighthouse tab
3. Select "Mobile" device
4. Check "Accessibility" category
5. Click "Analyze page load"
6. Verify touch targets score
```

## Common Pitfalls

### ❌ Don't Do This
```tsx
// Fixed width on mobile (causes overflow)
<div className="w-[600px]">

// Horizontal flex without wrapping (buttons overflow)
<div className="flex gap-2">
  <button>...</button>
  <button>...</button>
  <button>...</button>
  <button>...</button>
</div>

// Small touch targets
<button className="px-2 py-1 text-xs">

// No mobile breakpoint for complex layouts
<div className="flex justify-between">
```

### ✅ Do This Instead
```tsx
// Full width on mobile, constrained on desktop
<div className="w-full md:w-[600px]">

// Stack on mobile, horizontal on desktop
<div className="flex flex-col sm:flex-row gap-2">
  <button>...</button>
  <button>...</button>
  <button>...</button>
  <button>...</button>
</div>

// Touch-friendly targets
<button className="min-h-[44px] px-4 py-2">

// Responsive flex layout
<div className="flex flex-col sm:flex-row sm:justify-between gap-4">
```

## Resources

- **WCAG 2.5.5**: Touch target size guidelines (44x44px minimum)
- **Tailwind Docs**: https://tailwindcss.com/docs/responsive-design
- **useMediaQuery Hook**: `/frontend/src/hooks/useMediaQuery.ts`
- **Modal Component**: `/frontend/src/components/ui/Modal.tsx`
- **Button Component**: `/frontend/src/components/ui/Button.tsx`

## Questions?

Refer to implemented examples:
- `/frontend/src/pages/planning/PlansPage.tsx` - Responsive header
- `/frontend/src/pages/planning/PlanDetailPage.tsx` - Responsive tabs, stats, actions
- `/frontend/src/pages/planning/KanbanBoardPage.tsx` - Mobile detection, conditional rendering
