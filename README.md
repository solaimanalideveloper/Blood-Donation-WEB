# Blood-Donation-WEB

## Project Name

LifeDrop Blood Donation Management System - Frontend

## Project Purpose

A Next.js client for managing blood donation requests, donor discovery, role-based dashboards, hospital workflows, funding/checkout, contact messages, and an AI-assisted chatbot.

## Main Features

- Session-based login and registration
- Role-based dashboards for admin, donor, volunteer, and other supported account roles
- Public donation-request browsing and filtering
- Donor search
- Donation request creation, viewing, editing, status transitions, and donation response actions
- Admin user, request, funding, hospital, and contact management
- Volunteer request review and authorized status updates
- Profile management
- Hospital browsing and hospital submission
- Funding history and Stripe Checkout handoff
- Public Contact Us form
- Gemini-backed chatbot UI/API route

## Technology Stack

- Next.js 15 App Router
- React 19
- TypeScript
- Tailwind CSS 3
- shadcn-style/base UI components
- React Hook Form
- Zod
- React Toastify
- Motion
- Three.js/react-three-fiber
- Gemini API integration through a Next.js server route

## Important npm Packages

| Package | Use |
|---|---|
| `next`, `react`, `react-dom` | Application framework and rendering |
| `typescript`, `tailwindcss`, `postcss`, `autoprefixer` | Type checking and styling |
| `zod`, `react-hook-form` | Validation and forms |
| `react-toastify` | User notifications |
| `lucide-react` | Icons |
| `motion` | UI animation |
| `@base-ui/react`, `class-variance-authority`, `cn` | UI primitives and style composition |
| `date-fns`, `react-day-picker` | Date utilities and selection |
| `@google/genai` | Gemini integration support |
| `three`, `@react-three/fiber`, `@react-three/drei` | 3D rendering support |

## Installation

```bash
cd Blood-Donation-WEB
npm install
```

Do not modify or commit `.env.local`. Configure the following environment variable names locally:

- `NEXT_PUBLIC_API_URL`
- `NEXT_PUBLIC_IMAGEBB_API_KEY`
- `GEMINI_API_KEY`
- `GEMINI_MODEL`
- `GEMINI_FALLBACK_MODEL`
- `CHATBOT_REQUIRE_AUTH`

## Development

```bash
npm run dev
```

The frontend development server is configured for port `3000`.

Useful checks:

```bash
npm run typecheck
npm test
npm run lint
```

## Production Build

```bash
npm run build
npm start
```

## Deployment URLs

- Frontend live URL: `[FRONTEND_LIVE_URL]`
- Backend API URL: `[BACKEND_API_LIVE_URL]`
- GitHub repository: `[GITHUB_REPOSITORY_URL]`

Deployment and live private-route reload behavior are not verified.
