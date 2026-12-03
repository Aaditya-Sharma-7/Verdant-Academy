# PROJECT INSTRUCTIONS – ONLINE COURSE SELLING PLATFORM

## 1. READ PROJECT REQUIREMENTS FIRST

Before making any changes, carefully read the complete `SRS.md` file.

`SRS.md` is the main source of project requirements.

Follow its:
- Features and functionality.
- Pages and routes.
- UI/UX requirements.
- Design system.
- Project architecture.
- Development phases.
- Frontend interaction requirements.

Important rules:
- Never ignore SRS requirements.
- Never randomly change project requirements.
- Do not invent unnecessary features.
- If any requirement is unclear, inspect the existing project and SRS before making assumptions.
- Always follow the latest updated version of SRS.md.

## 2. TECHNOLOGY RULES

Use the following technology stack:

- Next.js App Router.
- React.
- TypeScript.
- Tailwind CSS.
- Shadcn UI.
- Lucide React.
- React Hook Form.
- Zod.
- Recharts.
- Sonner.

Additional rules:

- Do not change the technology stack without a strong reason.
- Use Next.js App Router for routing.
- Use TypeScript for all application components and logic.
- Use Next.js Link for internal navigation.
- Use Next.js Image for optimized images wherever appropriate.
- Use Server Components by default.
- Use Client Components only when interactivity is required.
- Follow Next.js best practices.

## 3. STRICT COLOR RULES

The approved design theme is:

**Natural Neutral + Sage Green**

Use these exact design colors:

| Color | Hex Code |
|---|---|
| Primary | #374151 |
| Secondary | #6B7280 |
| Accent | #6B8F71 |
| Background | #FFFFFF |
| Secondary Background | #F9FAF9 |
| Card Background | #FFFFFF |
| Border | #E5E7EB |
| Primary Text | #1F2937 |
| Secondary Text | #6B7280 |
| Success | #16A34A |
| Error | #DC2626 |
| Warning | #CA8A04 |

### STRICTLY PROHIBITED COLORS

Never use:

- Blue.
- Navy.
- Indigo.
- Cyan.
- Teal.
- Orange.
- Yellow.
- Peach.
- Golden.
- Warm Beige.
- Warm Brown.

These restrictions apply to:

- Backgrounds.
- Buttons.
- Links.
- Icons.
- Badges.
- Charts.
- Gradients.
- Borders.
- Shadows.
- Hover states.
- Focus states.
- Active states.
- Loading indicators.

Do not introduce random colors.

Use the approved color palette consistently throughout the entire application.

## 4. UI/UX DESIGN RULES

The website must look like a premium commercial online learning platform.

Prioritize:

- Clean and professional layouts.
- Modern typography.
- Consistent spacing.
- Beautiful course cards.
- Professional navigation.
- Attractive hero sections.
- Proper visual hierarchy.
- Subtle shadows.
- Natural sage green accents.
- Responsive layouts.
- Smooth interactions.
- Proper empty states.
- Loading skeletons.
- Attractive forms.
- Consistent buttons and inputs.
- Professional dashboards when their development phase begins.

Avoid:

- Basic template-looking designs.
- Unnecessary animations.
- Excessive gradients.
- Overcrowded sections.
- Inconsistent spacing.
- Random colors.
- Duplicate UI components.
- Excessive rounded pill designs.
- Unnecessary decorative elements.

Every page should feel like part of the same professional platform.

## 5. CODING RULES

Write clean, readable, and maintainable code.

Follow these rules:

- Use reusable components.
- Avoid unnecessary code duplication.
- Keep components small and manageable.
- Use meaningful variable and function names.
- Use proper TypeScript types.
- Avoid `any` unless absolutely necessary.
- Avoid unnecessary use of `useEffect`.
- Use proper state management.
- Keep business logic separate from UI wherever appropriate.
- Do not put the entire application inside one large component.
- Do not create duplicate components for the same purpose.
- Do not leave unused imports or variables.
- Do not leave broken imports.
- Do not ignore TypeScript errors.
- Follow consistent naming conventions.

### Next.js Rules

- Use Server Components by default.
- Add `"use client"` only when required.
- Use Next.js Link for internal navigation.
- Use appropriate layouts for different sections.
- Use dynamic routes where required.
- Keep route files organized.
- Follow the App Router folder structure.
- Use proper metadata for SEO.

## 6. PROJECT ARCHITECTURE

Follow the folder structure defined in Section 23 of `SRS.md`.

Keep the application organized into separate sections.

Maintain separation between:

- Authentication components.
- Common UI components.
- Public website components.
- Student components.
- Instructor components.
- Admin components.
- Mock data.
- Services.
- Hooks.
- Providers.
- Stores.
- Types.
- Utility functions.
- Validation schemas.

Architecture rules:

- Follow the updated SRS folder structure.
- Do not create unnecessary folders.
- Do not place unrelated files together.
- Keep components reusable.
- Keep mock data separate from UI components.
- Keep validation schemas separate from forms.
- Keep shared components inside appropriate common folders.
- Extend the existing architecture only when necessary.

Before creating or moving files, inspect the existing project structure.

## 7. FRONTEND-ONLY PROJECT RULES

This project is strictly frontend only.

Do not:

- Create a backend.
- Create an Express server.
- Connect MongoDB.
- Create backend APIs.
- Create backend controllers.
- Create backend models.
- Implement real authentication.
- Integrate real payment gateways.
- Implement real email verification.
- Implement real server-side file uploads.
- Store passwords or sensitive information in LocalStorage.

Use:

- Realistic mock data.
- Frontend state management.
- Context API or Zustand where appropriate.
- LocalStorage only for safe demo state.
- Mock service functions.
- Frontend validation using Zod.
- React Hook Form for forms.

All visible interactions should work using mock data.

The application should behave like a realistic course-selling platform without requiring a backend.

## 8. FUNCTIONALITY RULES

Do not create buttons or interactions that look functional but do nothing.

Implement appropriate frontend behavior for:

- Navigation links.
- Search.
- Filters.
- Sorting.
- Pagination.
- Wishlist.
- Shopping cart.
- Coupon application.
- Forms.
- Tabs.
- Modals.
- Dropdowns.
- Notifications.
- User profile interactions.
- Mock authentication flows.
- Course enrollment.
- Learning progress.
- Reviews and ratings.
- Dashboard interactions when their phase begins.

Use Sonner for toast notifications.

Use proper loading, success, and error states.

Do not use browser `alert()` for application interactions.

Every interactive element should have a meaningful action.

## 9. RESPONSIVE DESIGN RULES

Every page must work properly on:

- Mobile: 375px and 425px.
- Tablet: 768px.
- Laptop: 1024px.
- Desktop: 1440px.

Requirements:

- Mobile-friendly navigation.
- Responsive grids.
- Proper image scaling.
- Responsive typography.
- Consistent spacing across devices.
- No horizontal overflow.
- Properly sized buttons and inputs.
- Usable forms on mobile.
- Properly responsive tables and dashboards.

Always check responsive layouts after completing a page or major component.

## 10. DEVELOPMENT WORKFLOW

Follow the development phases mentioned in `SRS.md`.

Before starting any phase:

1. Read the relevant SRS requirements.
2. Inspect the existing project.
3. Identify completed features.
4. Identify missing features.
5. Prepare a clear implementation plan.

After completing a feature or phase:

1. Check all created and modified files.
2. Fix TypeScript errors.
3. Fix broken imports.
4. Fix console errors.
5. Test navigation.
6. Test buttons and forms.
7. Test all major interactions.
8. Check responsive design.
9. Fix any issues found.
10. Update the development progress checklist.

Do not move to the next phase until the current phase is working properly.

Do not repeat already completed work unnecessarily.

## 11. EXISTING PROJECT STATUS AND CURRENT PRIORITY

### Completed Phases

The following phases have already been implemented:

- Phase 1 – Project Setup.
- Phase 2 – Complete Public Website.

Do not recreate these phases from scratch.

Do not delete or unnecessarily modify their existing working code.

### Important Instructions After SRS Updates

Whenever `SRS.md` is updated:

1. Read the complete updated SRS.md.
2. Inspect the existing project.
3. Compare the updated requirements with the current implementation.
4. Identify newly added, removed, or modified requirements.
5. Prepare a list of required changes.
6. Preserve all existing working features.
7. Modify only the affected files.
8. Test all affected functionality.
9. Update the progress checklist.

Do not assume that everything in the updated SRS is missing.

Always check the existing implementation before writing new code.

### Current Development Priority

Phase 1 and Phase 2 are already completed.

Do not automatically start Phase 3.

Wait for explicit instructions before starting:

**Phase 3 – Authentication UI.**

After receiving permission, follow the remaining phases in the exact order defined in SRS.md.

## 12. IMPORTANT PROJECT RULES

- Inspect existing files before editing.
- Never delete important project files unnecessarily.
- Never overwrite working code without a valid reason.
- Do not recreate existing components unnecessarily.
- Do not invent features outside the SRS.
- Do not use Lorem Ipsum.
- Use meaningful mock content.
- Do not leave buttons non-functional.
- Do not use browser alert().
- Maintain consistent design tokens.
- Maintain code quality.
- Fix errors instead of hiding them.
- Do not install unnecessary dependencies.
- Do not change the project architecture randomly.
- Do not modify unrelated files.
- Do not claim a feature is complete without testing it.

## 13. IMAGE AND CONTENT RULES

Use high-quality and relevant images for:

- Course thumbnails.
- Instructor profiles.
- Category cards.
- Homepage sections.
- Testimonials where appropriate.

Image rules:

- Use images relevant to the content.
- Maintain consistent image aspect ratios.
- Avoid stretched or distorted images.
- Use appropriate alt text.
- Use optimized images.
- Avoid broken image links.
- Use meaningful mock content instead of Lorem Ipsum.

Keep the visual quality consistent across all pages.

## 14. ACCESSIBILITY RULES

Follow basic accessibility practices:

- Use semantic HTML.
- Use proper heading hierarchy.
- Add labels to form inputs.
- Add alt text to meaningful images.
- Use accessible buttons.
- Support keyboard navigation.
- Maintain readable color contrast.
- Provide visible focus states.
- Make modals and dropdowns accessible.
- Do not use clickable div elements when a button or link is appropriate.

## 15. SEO RULES

Follow the SEO requirements mentioned in SRS.md.

Use:

- Unique page titles.
- Meta descriptions.
- Open Graph metadata.
- Proper heading hierarchy.
- Semantic HTML.
- Optimized images.
- Appropriate alt text.
- Sitemap.
- Robots configuration.

Avoid duplicate page metadata.

## 16. FINAL QUALITY CHECK

Before declaring any feature or phase complete, verify:

- The application starts without errors.
- All relevant pages open correctly.
- No broken imports exist.
- No TypeScript errors remain.
- No unnecessary console errors remain.
- Navigation works correctly.
- Buttons and forms work.
- Mock data displays correctly.
- Responsive layouts work.
- No prohibited colors are used.
- Existing working features remain intact.
- The implementation follows SRS.md.

Always provide an honest progress report.

Clearly mention:

- What was completed.
- What was modified.
- What was tested.
- What remains pending.
- Any errors that could not be resolved.

**FINAL RULE:**

The latest `SRS.md` is the main source of project requirements.

This `AGENTS.md` defines how those requirements must be implemented.

Always follow both files together.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
