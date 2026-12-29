# Frontend Agent Guide

এই file `Blood-Donation-WEB/`-তে কাজ করা coding agent-এর জন্য। সম্পূর্ণ product, route ও backend endpoint map `README.md`-এ আছে। Backend source sibling `Blood-Donation-API/`-এ।

## System context

- Frontend: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS।
- Backend: Express 5 + TypeScript + MongoDB + Better Auth sessions/JWT Bearer auth + Zod + RBAC।
- Roles: `admin`, `donor`, `recipient`, `hospital`, `volunteer`; public registration roles backend schema-তে সীমিত।
- API calls `lib/api.ts` দিয়ে `NEXT_PUBLIC_API_URL` + `/api/v1`-এ cookie credentials-সহ যায়।
- Gemini UI `app/api/chat/route.ts` ব্যবহার করে; সেটি Express chatbot endpoint-এর সমান নয়।

## Frontend change rules

1. আগে সংশ্লিষ্ট App Router page, imported component, hook, API helper, role navigation এবং test পড়ুন; local design/TypeScript conventions অনুসরণ করুন।
2. Backend endpoint বানিয়ে ধরে নেবেন না। API contract দরকার হলে `Blood-Donation-API/src/modules/` source ও API README মিলিয়ে নিন।
3. API call `lib/api.ts` দিয়ে করুন; credentials, typed error handling, loading/empty/error states বজায় রাখুন। Secret বা server-side key client bundle-এ পাঠাবেন না।
4. Frontend `ProtectedRoute` role অনুযায়ী UI আড়াল করতে পারে, কিন্তু authorization API-তে enforce করতে হবে। Client-side role-কে server truth হিসেবে ব্যবহার করা যাবে না।
5. Donor শুধু নিজের request manage করতে পারে; volunteer create/edit/delete নয়; admin-only pages admin guard-এ রাখুন। Eligibility/ownership backend-এর সিদ্ধান্ত।
6. Donation status, payment status বা funding amount client থেকে নিজে “confirmed” করবেন না। Payment `paid` কেবল verified backend webhook response থেকে দেখান।
7. Responsive dashboard-এ sidebar-পরবর্তী content width মাথায় রাখুন; card/table/form-এর long text/actions যেন overlap না করে। Target mobile/tablet/desktop width verify করুন।
8. Contact form/API error, Gemini timeout/quota, auth failure এবং retry state স্পষ্ট দেখান; success-shaped fallback ব্যবহার করবেন না।
9. Gemini key server-only (`GEMINI_API_KEY`); কখনো `NEXT_PUBLIC_*` নয়। Avatar upload backend-এর proxy দিয়ে করতে হবে; ImageBB key শুধু API server-এর `IMAGEBB_API_KEY` হিসেবে থাকবে।
10. `.env`, `.env.local`, API credentials, user data বা admin password পড়া/output/commit করবেন না।
11. Route বা API behavior বদলালে দুই project-এর README এবং focused tests একসঙ্গে update করুন।

## Project documentation rules

- এই project-এ যেকোনো feature, bug fix, refactor, config/dependency বা documentation update শেষ করলে এই `agent.md`-এর **Project update log**-এ তারিখসহ সংক্ষিপ্ত entry যোগ করুন। কাজ শেষ করার আগে log update করাও task-এর অংশ।
- Entry-তে কী বদলেছে, সংশ্লিষ্ট page/component/module বা user-visible/API behavior, এবং কোন test/typecheck/build চালানো হয়েছে ও ফল কী—এসব লিখুন। Secret, credential, ব্যক্তিগত তথ্য বা অপ্রয়োজনীয় implementation dump লিখবেন না।
- Page/route, role capability, API integration, setup, environment variable name, command, limitation বা deployment নির্দেশনা বদলালে বিস্তারিত `README.md`-ও একই সঙ্গে হালনাগাদ করুন। README হবে বর্তমান project-এর বিস্তারিত guide; প্রতিটি ছোট change-এর changelog নয়।
- Frontend ও backend—দুই project-এ প্রভাব ফেলা change হলে দুই folder-এর README এবং দুই `agent.md`-এর update log-ই মিলিয়ে হালনাগাদ করুন।

## Project update log

- 2026-12-30 — যেকোনো পরবর্তী project change-এর সংক্ষিপ্ত dated record রাখার নিয়ম যোগ করা হয়েছে; README-তে বিস্তারিত বর্তমান project documentation রাখার নির্দেশ স্পষ্ট করা হয়েছে।
- 2026-12-30 — Backend auth documentation হালনাগাদ: web-এর cookie session flow অপরিবর্তিত, API sign-up/sign-in থেকে JWT Bearer token-ও দেয়। Backend `npm test` (44 pass), typecheck ও build pass; frontend code অপরিবর্তিত।
- 2026-12-30 — Avatar upload ImageBB-তে সরাসরি browser থেকে না গিয়ে backend proxy ব্যবহার করে; browser-exposed key সরানো হয়েছে। Frontend tests (29), typecheck/build pass।

## Role-specific UI

- Admin: user, donation request, funding/payment, hospital ও contact management; admin dashboard trends।
- Donor: own requests, donor profile/search, অন্যের pending request accept, funding/profile।
- Volunteer: request review/status transitions ও overview; sensitive donor contact info expose নয়।
- Recipient/Hospital: supported additional APIs/UI যতটুকু আছে ততটুকুই documented করুন; সম্পূর্ণ dedicated workflow আছে বলে অনুমান করবেন না।

## Source map

- `app/`: public, auth, dashboard, payment, contact, chatbot routes
- `components/layout/`: Navbar/Footer/DashboardLayout/ProtectedRoute
- `components/dashboard/`: donation request form/types/table
- `components/ui/`: reusable fields/dialog/dropdown
- `hooks/`: auth and motion hooks
- `lib/api.ts`, `lib/auth-context.tsx`: API/session foundation
- `lib/*test*`, `app/api/chat/route.test.mjs`: focused behavior tests

## Verify changes

```bash
npm test
npm run typecheck
npm run build
```

UI change-এ browser viewport interaction বা screenshot দিয়ে visual result verify করুন। `next build` existing dev server-এর সঙ্গে একই `.next` directory share করতে পারে; dev server চললে build-এর পরে dev server cache/stale chunk issue হলে clean restart করে verify করুন।

## Known project constraints

- `middleware.ts`/React Query integration নেই; server API authentication-ই actual security boundary।
- Web auth Better Auth session cookie-ভিত্তিক; API Better Auth session cookie এবং JWT Bearer token দুটোই সমর্থন করে।
- Production URLs, real Stripe/Gemini setup, all-route reload এবং full E2E QA verified নয়।
- README-এর limitation/placeholder গুলো যাচাই ছাড়া “complete” হিসেবে মুছবেন না।
