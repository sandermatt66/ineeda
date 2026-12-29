# Design Guidelines: Service Provider Matching Platform

## Design Approach

**Selected Approach**: Reference-Based, drawing inspiration from trusted marketplace platforms like Thumbtack, Angi, and Nextdoor with enhanced focus on trust, transparency, and ease of use.

**Core Principle**: Build confidence through visual clarity and prominent trust signals while maintaining an approachable, professional aesthetic that appeals to both homeowners seeking services and service providers building their business.

## Color Palette

**Primary Colors (Trust & Professionalism)**
- Primary Blue: 210 85% 45% (Deep, trustworthy blue for CTAs and key actions)
- Primary Dark: 210 90% 35% (Hover states, emphasis)

**Neutrals (Clean Foundation)**
- Background: 0 0% 98% (Off-white, warm and inviting)
- Surface: 0 0% 100% (Pure white for cards and inputs)
- Text Primary: 220 15% 20% (Dark blue-gray for body text)
- Text Secondary: 220 10% 50% (Medium gray for supporting text)
- Border: 220 13% 88% (Subtle borders)

**Accent Colors (Strategic Use Only)**
- Success Green: 145 65% 42% (Verification badges, success states)
- Warning Orange: 35 85% 55% (Payment reminders, important notices)

**Dark Mode**
- Background: 220 15% 12%
- Surface: 220 15% 18%
- Text Primary: 210 10% 92%
- Text Secondary: 210 8% 70%

## Typography

**Font Families**
- Primary: 'Inter' via Google Fonts (UI, body text, forms)
- Headings: 'Inter' with tighter tracking (-0.02em for large headings)

**Type Scale**
- Hero Headline: text-5xl md:text-6xl, font-bold, tracking-tight
- Section Headers: text-3xl md:text-4xl, font-bold
- Card Titles: text-xl, font-semibold
- Body: text-base, font-normal, leading-relaxed
- Small Print: text-sm, leading-normal

## Layout System

**Spacing Primitives**: Use Tailwind units of **2, 4, 8, 12, 16, 20** for consistent rhythm
- Component padding: p-4, p-6, p-8
- Section spacing: py-12 (mobile), py-20 (desktop)
- Card gaps: gap-6, gap-8
- Form fields: space-y-4

**Container Strategy**
- Max-width: max-w-7xl for main content
- Form containers: max-w-2xl (centered, comfortable reading)
- Search interface: max-w-4xl

## Component Library

### Hero Section
- Full-width background image (woman shaking hands with service provider)
- Overlay gradient: from 220 20% 15% at 60% opacity to transparent
- Centered content with prominent search interface
- Trust badges positioned below search: "Never Sell Your Data" | "100% Vetted Providers" | "Real Local Businesses"

### Search Interface (Primary User Action)
- Autocomplete dropdown with service provider icons (wrench for plumber, gavel for lawyer)
- Large, friendly input fields with clear labels
- Single prominent "Find Providers" button
- Positioned prominently in hero with subtle shadow for depth

### Provider Cards (Search Results)
- Clean white cards with subtle shadow and hover lift effect
- Provider name (text-xl, font-semibold)
- Service types (text-sm badges with light background)
- Coverage zip codes displayed as pills
- Verification badge (green checkmark icon)
- Contact button (primary blue, full-width on mobile)

### Registration Form (Service Providers)
- Multi-step wizard: Company Info → Service Areas → Payment
- Progress indicator at top showing current step
- Zip code selector with visual counter showing 3-9 selected
- Clear pricing display: "$50/month per zip code" with running total
- Stripe payment elements integrated seamlessly

### Trust & Privacy Section
- Dedicated section with shield/lock iconography
- Three-column layout on desktop (single column mobile):
  - "Your Data, Your Privacy" - Never sold policy
  - "Thoroughly Vetted" - Verification process
  - "Real Businesses" - Anti-data mining commitment
- Light background (subtle blue tint: 210 40% 97%) to distinguish from main content

### Navigation
- Sticky header with logo left, navigation center, "Register as Provider" CTA right
- Mobile: Hamburger menu with slide-in drawer
- Links: For Users | For Providers | How It Works | Pricing

### Footer
- Three-column layout: Company Info | Quick Links | Contact
- Newsletter signup with privacy reassurance
- Social proof: "Connecting communities with trusted services since 2025"

## Images

**Hero Background Image**
- Professional photograph of a woman (homeowner) shaking hands with a service provider (in work attire/uniform)
- Setting: Front porch or home entrance (bright, welcoming)
- Style: Authentic, diverse representation, natural lighting
- Position: background-center with cover
- Aspect ratio consideration: Works at both desktop (16:9) and mobile (9:16) crops

**Additional Photography**
- "How It Works" section: 3 photos showing search → match → connect process
- Service provider registration page: Photo of business owner at work (authentic, approachable)
- All images should convey trust, professionalism, and community connection

## Interaction Patterns

**Autocomplete Behavior**
- Dropdown appears after 2 characters typed
- Keyboard navigation (arrow keys, enter to select)
- Service type icons appear inline with suggestions
- Smooth slide-down animation (150ms)

**Form Validation**
- Real-time validation with inline error messages
- Success states with green checkmarks
- Clear error states in orange with helpful messaging
- Disabled state for submit buttons until form valid

**Loading States**
- Search: Skeleton cards with pulse animation
- Payment: Secure lock icon with "Processing securely..." message
- Provider registration: Step-by-step progress saved

**Micro-interactions**
- Button hover: Slight scale (scale-105) and shadow increase
- Card hover: Lift effect with shadow-lg transition
- Input focus: Blue ring with smooth transition
- Success animations: Subtle checkmark fade-in for confirmations

## Accessibility

- WCAG AA compliant color contrast ratios (4.5:1 minimum)
- All interactive elements keyboard accessible
- Screen reader labels for icon-only buttons
- Focus indicators clearly visible in both light and dark modes
- Form labels always visible (no placeholder-only inputs)

## Progressive Web App Features

- Offline search history cached
- Install prompt after second visit
- Custom app icon with blue/white theme
- Splash screen matching brand colors
- "Add to Home Screen" encouragement for frequent users