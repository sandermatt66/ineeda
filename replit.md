# I Need A... - Service Provider Matching Platform

## Overview

"I Need A..." is a marketplace platform that connects homeowners with verified local service providers. The application enables users to search for services by zip code and service type, while allowing service providers to register, manage their coverage areas, and receive customer inquiries. The platform emphasizes trust, privacy, and transparency, positioning itself as a privacy-first alternative to traditional lead generation services.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack**
- **Framework**: React with TypeScript
- **Build Tool**: Vite for fast development and optimized production builds
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **UI Components**: Radix UI primitives with shadcn/ui component library
- **Styling**: Tailwind CSS with custom design system based on design_guidelines.md

**Design System**
- Custom color palette focused on trust and professionalism (primary blue: `210 85% 45%`)
- Typography using Inter font family via Google Fonts
- Consistent spacing primitives (2, 4, 8, 12, 16, 20)
- Light and dark mode support via ThemeProvider
- Component styling follows "New York" shadcn variant

**Key Pages**
- Home: Hero search interface with service type selection and zip code input
- Search Results: Displays providers based on location and service type
- Register: 3-step provider registration flow (Company Info → Services → Coverage & Payment) with interactive map-based zip code selection dialog supporting 3-12 zip codes
- Registration Success: Payment confirmation page
- How It Works: Informational page explaining the platform flow
- Providers Page: Marketing page for service providers

**Registration Flow (Updated)**
- **Step 1**: Company Information - collect business details and primary address
- **Step 2**: Service Selection - choose 1+ services to offer (checkboxes)
- **Step 3**: Coverage Area & Payment - select 3-12 zip codes via pop-up map dialog, then complete payment
- **Unified Coverage Model**: Selected zip codes apply to ALL chosen services (not per-service selection)
- **ZipSelectionDialog**: Pop-up dialog containing interactive map for zip selection with state sync via useEffect
- **Billing Details Prefill**: Registration form data (name, address) automatically prefills Stripe PaymentElement to prevent ZIP validation errors
- **Pricing**: services × zip_codes × $25/month (e.g., 3 services × 6 zips = $450/month)

### Backend Architecture

**Technology Stack**
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript
- **ORM**: Drizzle ORM for type-safe database operations
- **Database Driver**: Neon serverless PostgreSQL client with WebSocket support

**API Design**
- RESTful API endpoints under `/api` prefix
- JSON request/response format
- Session-based architecture (session management infrastructure present)
- Request/response logging middleware for API endpoints

**Key Endpoints**
- `GET /api/search`: Search providers by zip code and service type with 10-mile radius (returns maximum 3 closest providers)
- `GET /api/services`: Retrieve available service types
- `GET /api/nearby-zips`: Return nearby zip codes within 25-mile radius with capacity status (0-3 providers per service)
- `GET /api/geojson/:filename`: Serve GeoJSON files with correct application/json content-type for map visualization
- `POST /api/register`: Provider registration with service and coverage area selection
- `POST /api/create-subscription`: Create Stripe subscription with embedded payment (replaces Checkout)
- `POST /api/stripe-webhook`: Handle Stripe webhook events for payment confirmation

### Data Storage

**Database**: PostgreSQL (via Neon serverless)

**Schema Design**
- `users`: Authentication (currently minimal implementation with username/password)
- `zip_codes`: Comprehensive US zip code database with geolocation (latitude/longitude) for proximity search
- `services`: Service type catalog (35+ predefined services from accountant to window cleaner)
- `providers`: Service provider company information including contact details and primary business address (street, city, zip - no PO Boxes allowed)
- `provider_services`: Many-to-many relationship between providers and services
- `service_coverage`: Many-to-many relationship linking providers to zip codes per service
- `zip_code_waitlist`: Tracks user interest in uncovered areas

**Indexing Strategy**
- Latitude/longitude composite index on `zip_codes` table for geolocation queries
- Primary and foreign key constraints for referential integrity

**Geolocation Features**
- Haversine formula implementation for distance calculation between coordinates (clamped to prevent NaN errors)
- 10-mile radius search capability from target zip code
- Distance sorting for search results
- Maximum 3 providers returned per search (closest to queried zip code)
- Scarcity model: Shows only the best-positioned providers to signal quality
- 25-mile radius map-based zip code selection for provider registration
- Batched capacity queries for efficient multi-zip lookups

### Payment Processing

**Provider**: Stripe

**Integration Points**
- Stripe Checkout for provider registration payments
- Stripe Elements and React Stripe.js for payment UI
- Webhook endpoint for payment confirmation (infrastructure present)
- Pricing model: $25/month per zip code coverage

**Payment Flow**
1. Provider completes registration form with service and zip code selection
2. System creates Stripe Checkout session
3. User redirected to Stripe for payment
4. Upon success, redirected to registration success page with session_id
5. Webhook confirms payment and activates provider account (to be implemented)

## External Dependencies

### Third-Party Services

**Stripe** (v8.1.0)
- Purpose: Payment processing for provider subscriptions
- Integration: @stripe/stripe-js and @stripe/react-stripe-js
- API Version: 2025-09-30.clover

**Neon Database** (@neondatabase/serverless v0.10.4)
- Purpose: Serverless PostgreSQL hosting
- Features: WebSocket-based connection pooling for serverless environments

### UI Component Libraries

**Radix UI** (Multiple packages v1.x-2.x)
- Provides unstyled, accessible component primitives
- Key components: Dialog, Dropdown Menu, Select, Toast, Checkbox, Radio Group, Tabs, Accordion

**shadcn/ui**
- Pre-styled component library built on Radix UI
- Configuration: "new-york" style variant with neutral base color
- Path aliases configured for easy imports

### Build and Development Tools

**Vite** (Latest)
- Development server with HMR
- Production build optimization
- Plugin ecosystem including Replit-specific plugins for development

**Drizzle Kit**
- Database migration tool
- Schema push capability for rapid development
- TypeScript schema definitions

### Data Sources

**US Zip Code Database**
- Two CSV files required: coordinate data and location data (city/state)
- Seeding script: `server/seed-zipcodes.ts` processes and imports data
- ~42,000+ US zip codes with full geolocation data

**Service Type Database**
- Predefined list of 38 professional service categories
- Seeding script: `server/seed-services.ts`
- Includes both display names and URL-friendly values

**GeoJSON Boundary Files**
- 9 US state boundary files for zip code visualization on interactive map
- States covered: California (CA), Nevada (NV), Oregon (OR), Georgia (GA), Florida (FL), Alabama (AL), Tennessee (TN), North Carolina (NC), South Carolina (SC)
- Source: OpenDataDE GitHub repository (US Census TIGER/Line data converted to GeoJSON)
- Location: `public/geojson/*.geojson` (served via `/api/geojson/:filename` endpoint)
- Purpose: Enable providers to visually select coverage areas during registration
- Geographic focus: Georgia and surrounding border states for regional expansion

### Font Resources

**Google Fonts** (Inter)
- Loaded via CDN in client/index.html
- Weights: 400, 500, 600, 700, 800, 900
- Used for all UI text and headings