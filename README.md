# Blood Donation Application — Frontend

Blood Donation Application donor, blood requester, volunteer, hospital ও admin-কে blood-donation coordination-এর workflow-তে যুক্ত করে। এই folder-এর Next.js application হলো user-facing web client। Backend API-ও এখানে সংক্ষেপে আছে, কারণ pages সেটির ওপর নির্ভরশীল।

## দুই project কীভাবে যুক্ত

| Project | কাজ |
|---|---|
| `Blood-Donation-WEB/` | Next.js App Router UI, forms, dashboards, API client, Gemini chatbot server route |
| `Blood-Donation-API/` | Express REST API, MongoDB, Better Auth sessions plus JWT Bearer auth, RBAC, validation, Stripe/webhook, domain rules |

Frontend-এর `lib/api.ts` `NEXT_PUBLIC_API_URL`-কে base URL করে `/api/v1` endpoint-এ `credentials: "include"` পাঠায়। User role, account status, data ownership এবং payment state-এর authority backend; frontend role guard কেবল UI/navigation control।

## User role ও page capabilities

### Donor

- Register করে profile ও backend-proxied ImageBB avatar upload করতে পারে; donor default role।
- Donor profile, availability/opt-in, blood group ও location manage করে।
- নিজের donation request তৈরি, দেখা, pending অবস্থায় edit/cancel করতে পারে।
- Public pending request browse করে; নিজের request ছাড়া অন্য pending request-এ Donate confirmation দিয়ে accept করতে পারে।
- Donor search, funding/Stripe checkout, profile এবং chatbot ব্যবহার করে।

### Volunteer

- Volunteer dashboard-এ donor/funding/request summaries ও request trend দেখে।
- সব request filter/paginate করে review করে এবং backend-অনুমোদিত transition করে।
- Request create/edit/delete করতে পারে না। `done` করার আগে backend donor, hospital, profile ও inventory eligibility যাচাই করে।
- Profile ও chatbot route-ও আছে।

### Admin

- Overview, daily/weekly/monthly request chart, recent users/request/funding data দেখে।
- User list/detail, role/status update এবং deactivate action করে।
- All donation request manage করে।
- Hospital submissions approve/reject/edit/delete এবং hospital reports/duplicates review করে।
- Funding/payment records ও contact inbox manage করে।
- Admin-এর নিজের profile, donor availability/appointment ও request-related extra workflow আছে।

### Recipient ও Hospital (অতিরিক্ত role)

- Recipient role নিজের request এবং permission-প্রাপ্ত funding/appointment workflow ব্যবহার করে।
- Hospital role inventory ও appointment API ব্যবহার করে; backend ownership enforce করে।
- Public hospital directory/detail এবং hospital submission page আছে। সব hospital role workflow-এর জন্য আলাদা full dashboard claim করা হচ্ছে না।

## Frontend route map

### Public/authentication

| Route | কাজ/access |
|---|---|
| `/` | Landing, how-it-works, pending request preview, Contact Us form |
| `/login`, `/register` | Session login এবং registration |
| `/donation-requests` | Public pending request list/filter |
| `/donation-requests/[id]` | Login-protected request details ও donor confirmation action |
| `/search-donors` | Blood group/location দিয়ে donor search |
| `/hospitals`, `/hospitals/[id]`, `/hospitals/add` | Hospital listing/detail/submission |
| `/contact` | Public contact form |
| `/chatbot` | AI Blood Donation Assistant |

### Dashboard ও payment

| Route | কাজ/access |
|---|---|
| `/dashboard` | Role অনুযায়ী admin/donor/volunteer dashboard |
| `/dashboard/profile` | Signed-in user profile |
| `/dashboard/create-donation-request` | Donor request creation |
| `/dashboard/my-donation-requests` | Donor-এর own requests |
| `/dashboard/my-donation-requests/[id]/edit` | Donor-এর pending request edit |
| `/dashboard/all-blood-donation-request` | Volunteer all-request view/status workflow |
| `/dashboard/admin` | Admin overview ও trends |
| `/dashboard/admin/users`, `/dashboard/admin/users/[id]` | Admin user management |
| `/dashboard/admin/requests`, `/dashboard/admin/donation-requests` | Admin request management ও extra donor/request workflow |
| `/dashboard/admin/funding` | Admin funding/payment review |
| `/dashboard/admin/hospitals` | Admin hospital moderation |
| `/dashboard/contacts` | Admin contact inbox/status update |
| `/dashboard/all-users` | Admin overview থেকে user listing link |
| `/dashboard/funding` | Authenticated funding history ও checkout start |
| `/dashboard/chatbot` | Dashboard chatbot |
| `/payment-checkout`, `/payment-status` | Stripe checkout handoff ও payment result |

Dashboard uses responsive sidebar/profile menu. `/donation-requests/[id]` private page না-লগ-ইন user-কে login-এ পাঠায়। API-তে আবার আলাদা auth/RBAC enforcement আছে।

## Backend API summary

API origin `NEXT_PUBLIC_API_URL`; route prefix `/api/v1`। API modules:

- Auth/users: Better Auth sign-up/sign-in/sign-out/session; self profile; admin user and donor-profile management।
- API sign-up/sign-in response-এ ১৫ মিনিটের HS256 `data.accessToken` দেয়। Web app protected API calls-এর আগে cookie-backed `POST /auth/refresh` করে; shared API helper Bearer JWT পাঠায় এবং 401 হলে একবার refresh করে retry করে।
- Donor: public-safe donor search and donor directory।
- Donation: request create/list/detail/edit/delete/status, donor acceptance, donation records, inventory eligibility।
- Hospital/inventory/appointments: hospital submission/moderation, hospital stock changes, appointment booking/status।
- Dashboard: role-scoped statistics, inventory summary, admin/volunteer overview and trends।
- Funding/payment: funding records, Stripe Checkout, payment status, signature-verified/idempotent Stripe webhook।
- Contact: public message submission; admin inbox and `new → read → resolved` workflow।
- Chatbot: Express rule-based FAQ at `/api/v1/chatbot/message`।

Success response generally `{ data, meta? }`; errors use `{ error: { code, message, details? } }`. Request schemas/ownership rules backend source-এ authoritative; frontend API উদ্ভাবন করবেন না। বিস্তারিত endpoint table sibling `Blood-Donation-API/README.md`-এ।

## Gemini chatbot

Chat UI `/chatbot` এবং `/dashboard/chatbot` `app/api/chat/route.ts`-এর same-origin `POST /api/chat` ব্যবহার করে। এই Next.js server route Gemini API call করে; API key `GEMINI_API_KEY` server-side variable। Route session requirement (configurable), input/history limits, rate limits, timeout/fallback এবং safe error response প্রয়োগ করে। Medical advice-এর জন্য healthcare professional-এর কাছে refer করে।

এটি backend-এর rule-based `/api/v1/chatbot/message` endpoint থেকে আলাদা—frontend Gemini route-কে Express API route হিসেবে document করবেন না।

## Frontend architecture

```text
app/                  App Router pages + page-level client components
components/layout/    public navbar/footer, dashboard layout, route guard
components/dashboard/ donation form/types/table
components/contact/   public contact form
components/profile/   avatar upload
components/ui/        reusable UI primitives
hooks/                auth and reduced-motion hooks
lib/api.ts            typed cookie-based API client
lib/auth-context.tsx  session hydration/sign-out state
lib/                  feature utilities/tests, location data, funding/payment helpers
app/api/chat/         server-side Gemini integration
```

## Technology

- Next.js 15 App Router, React 19, TypeScript
- Tailwind CSS 3; shadcn/Base UI-style components
- Zod, React Hook Form, React Toastify
- Motion, Lucide icons, date-fns/React Day Picker
- `@google/genai` via server-side Next.js route

## Local setup

```bash
cd Blood-Donation-WEB
npm install
cp .env.example .env.local
# local API URL ও server-only Gemini config নিজে configure করুন
npm run dev
```

Frontend dev port `3000`; backend সাধারণত `http://localhost:5000`। `NEXT_PUBLIC_API_URL` frontend-কে API origin জানায়।

Avatar upload backend-এর `POST /api/v1/uploads/avatar` endpoint দিয়ে যায়। ImageBB key শুধু backend-এর `IMAGEBB_API_KEY` environment variable-এ রাখুন; frontend-এ ImageBB key লাগবে না।

### Environment variables

- `NEXT_PUBLIC_API_URL`: local development-এ backend origin। Vercel-এ frontend ও API আলাদা deployment হলে `/api-proxy` দিন, যাতে browser request frontend origin-এই থাকে।
- `API_PROXY_TARGET`: `/api-proxy` rewrite-এর জন্য backend-এর absolute origin; এটি server-side build/deployment variable।
- `GEMINI_API_KEY`: Next server route-এর জন্য server-only; কখনো `NEXT_PUBLIC_` prefix নয়।
- `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`, `CHATBOT_REQUIRE_AUTH`: chatbot configuration।

Vercel frontend-এ same-origin cookie proxy চালু করতে `NEXT_PUBLIC_API_URL=/api-proxy` এবং `API_PROXY_TARGET=https://<backend-deployment-origin>` সেট করুন। Backend-এ `CORS_ORIGIN` ও `FRONTEND_URL`-এ frontend-এর exact origin, আর `API_URL`/`BETTER_AUTH_URL`-এ backend origin দিন। এতে browser cookie frontend host-এ first-party cookie হিসেবে থাকে। বিকল্পভাবে `app.example.com` ও `api.example.com` custom subdomain ব্যবহার করা যায়।

কোনো `.env*` file commit করবেন না। কেবল `.env.example`-এ placeholder রাখা যাবে।

## Commands

```bash
npm run dev
npm run typecheck
npm test
npm run build
npm start
```

`npm run dev` port `3000` ব্যবহার করে এবং একই port-এ duplicate frontend start আটকায়।

## Current verification and known gaps

- Local verification: frontend 23 tests, typecheck ও production build pass; backend validation/contract হিসেবে sibling API README-এর test section দেখুন।
- Full browser E2E, সব protected route reload, 375/768/1280 viewport QA এবং production smoke test deployment-এর আগে করতে হবে।
- Web-এর protected REST calls এবং chat auth check Bearer JWT পাঠায়। Backend required-auth route-এ JWT বাধ্যতামূলক; optional-auth routes এবং refresh/sign-out-এ cookie support থাকে।
- Next.js `middleware.ts` নেই; client `ProtectedRoute` আছে, আর API auth-ই permission-এর security boundary।
- Contact form আছে, কিন্তু Contact section-এ real support phone number এখনো দেওয়া নেই।
- Public signed-in navbar-এ dashboard/sign-out আছে; assignment-এর funding shortcut/avatar dropdown সেখানে পুরোপুরি নেই (dashboard topbar-এ profile menu আছে)।
- Live Gemini/Stripe credentials এবং service behavior environment/deployment-এ verify করতে হবে।

## Deployment/submission details

- Frontend live URL: `[FRONTEND_LIVE_URL]`
- Backend API URL: `[BACKEND_API_LIVE_URL]`
- Frontend repository: `[WEB_REPOSITORY_URL]`
- Backend repository: `[API_REPOSITORY_URL]`

Deployment সম্পন্ন ও যাচাই হওয়ার পরেই placeholder বদলাবেন। Admin password বা API secret README-তে রাখবেন না।
