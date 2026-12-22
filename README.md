# Smart Waste Management System

A full-stack MERN application that lets citizens report neighbourhood waste issues and allows municipal administrators to review, update, filter, and resolve reports.

## Objectives
- Make waste reporting simple and accessible.
- Give citizens clear report status tracking.
- Give administrators a secure operational dashboard.
- Demonstrate a complete MERN architecture for a college project.

## Features
- Bright responsive environmental design with persistent English, Tamil, Telugu, and Hindi translations
- Interactive Three.js eco-city with animated collection vehicle, draggable camera, clickable markers, and reduced-motion/low-power fallback
- User registration and login with bcrypt password hashing and JWT authentication
- Waste reporting with optional location, Cloudinary-hosted photo evidence, priority, anonymous flag, duplicate detection, and secure ownership rules
- Citizen dashboard with live report status history, pickup schedules, nearby location-aware hotspots, and notifications
- Configurable Green Guide chat assistant
- Persistent eco points, duplicate-safe daily challenge claims, achievements, leaderboard, and community cleanup campaigns
- Admin dashboard with MongoDB citizen/report/category analytics, OpenStreetMap hotspot view, report verification, staff assignment, collection scheduling, before/after evidence, and campaign management
- Status workflow: Reported → In Progress → Collected
- Loading, error, empty and confirmation states
- Backend ownership and role authorization

## Technology
- React 19 + Vite
- React Router
- Lucide React icons
- Three.js
- React Leaflet + OpenStreetMap
- Node.js + Express
- MongoDB + Mongoose
- bcryptjs + JSON Web Tokens
- Multer (memory-backed uploads), Cloudinary

## Folder Structure
```text
smart-waste-management/
├── client/
│   ├── src/
│   └── .env.example
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── models/
│   │   └── routes/
│   └── .env.example
└── README.md
```

## Installation

### 1. Backend
```bash
cd server
npm install
cp .env.example .env
npm run seed:admin
npm run dev
```

### 2. Frontend
```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Set `MONGO_URI` to a MongoDB Atlas or local MongoDB connection string. Set a long random `JWT_SECRET`.

## Environment Variables

Server:
- `PORT`
- `MONGO_URI`
- `JWT_SECRET`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `CLIENT_URL`
- `AI_API_KEY` (optional; required for Green Guide assistant responses)
- `AI_MODEL` (defaults to `gpt-4o-mini`)
- `AI_API_URL` (defaults to the OpenAI-compatible chat completions endpoint)
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET` (required for citizen report photo uploads; keep server-side only)

Client:
- `VITE_API_URL`

The example files contain names only. Never commit real `.env` files or passwords.

## API Endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a User |
| POST | `/api/auth/login` | Public | Login |
| POST | `/api/reports` | Authenticated | Create report; optional multipart `photo` upload (JPG/JPEG/PNG/WebP, max 5 MB) |
| GET | `/api/reports/my` | Authenticated | Current user's reports |
| GET | `/api/reports` | Admin | All reports, optional `?status=` filter |
| GET | `/api/reports/:id` | Owner or Admin | Report details |
| PUT | `/api/reports/:id` | Owner while Reported; Admin | Edit report |
| PATCH | `/api/reports/:id/status` | Admin | Change status |
| PATCH | `/api/reports/:id/operations` | Admin | Set staff, schedule, verification and cleanup photo |
| DELETE | `/api/reports/:id` | Owner while Reported; Admin | Delete report |
| GET | `/api/reports/admin/analytics` | Admin | Database-backed complaint, verification, collection and community-impact statistics |
| GET | `/api/reports/hotspots` | Authenticated | Open geotagged report locations |
| POST | `/api/contact` | Public | Submit a validated municipal support message |
| GET | `/api/contact/admin` | Admin | List contact messages |
| PATCH | `/api/contact/:id/status` | Admin | Update contact message status |
| POST | `/api/ai/assistant` | Authenticated | Environmental chat via configured AI provider |
| GET | `/api/rewards/summary` | Authenticated | Points, badges, challenges and history |
| POST | `/api/rewards/challenges/:key/claim` | Authenticated | Claim a daily challenge once per UTC day |
| GET | `/api/rewards/leaderboard` | Authenticated | Community points leaderboard |
| GET | `/api/campaigns` | Authenticated | Upcoming community cleanups |
| GET | `/api/campaigns/admin` | Admin | List all campaigns and completion status |
| POST | `/api/campaigns` | Admin | Create cleanup campaign |
| POST | `/api/campaigns/:id/join` | Authenticated | Join a campaign (duplicate/capacity guarded) |
| PATCH | `/api/campaigns/:id/complete` | Admin | Mark a started cleanup campaign completed |
| DELETE | `/api/campaigns/:id` | Admin | Cancel campaign |

## Test Login Instructions
1. Create a normal account through `/register`.
2. Configure `ADMIN_EMAIL` and `ADMIN_PASSWORD`, then run `npm run seed:admin` in `server`.
3. Login with the seeded administrator credentials.

## Verification
Run the frontend build:
```bash
cd client
npm run build
```

Run backend tests, including non-database API guard tests:
```bash
cd server
npm test
```

For live integration testing against the configured MongoDB and an already-seeded Admin account, start the API and run:
```powershell
$env:RUN_LIVE_API_TESTS='1'
npm test
Remove-Item Env:\RUN_LIVE_API_TESTS
```
The live test creates uniquely named temporary data and removes it afterward.

Start the backend and confirm `/api/health`:
```bash
cd server
npm run dev
```

Green Guide returns a clear service-unavailable message if `AI_API_KEY` is not configured. AI provider calls are not simulated. AI and Cloudinary credentials stay on the server. New report photos are uploaded to Cloudinary and their secure URLs are stored with MongoDB reports; existing legacy data-URL report photos and administrator after-cleaning photos remain supported. OpenStreetMap tiles are loaded from their public tile service and should be used with the displayed attribution.

## Screenshots
Add project screenshots here before final submission:
- Landing page
- Registration/login
- Report form
- My Reports
- Admin dashboard

## Deployment
Deploy the frontend to a static host such as Vercel or Netlify and the Express server to a Node-compatible host. Configure the production MongoDB URI and JWT secret through environment variables, and set `CLIENT_URL` and `VITE_API_URL` to the deployed origins.

## AI Usage Documentation
AI tools were used to inspect, scaffold, implement and review this project.

### Actual prompts used
1. “Upgrade my existing Smart Waste Management System into a premium, colourful, modern, AI-powered environmental platform.”
2. “Add an interactive 3D eco-city with buildings, trees, recycling stations, animated collection trucks, interactive markers, and a lightweight fallback.”
3. “Build an environmental assistant using a real configurable model API; do not present static responses as AI.”
4. “Add persistent eco rewards, citizen dashboard, nearby hotspots, anonymous reports, campaign management, and admin analytics without replacing existing authentication or APIs.”

### Code generated with AI
AI generated the initial project structure, Express models/routes, React pages/components, responsive styling, environment templates and documentation.

### Errors identified and changes made
- The initial Three.js build emitted an oversized chunk; the 3D experience was made lazy-loaded and Three.js code splitting was configured.
- The live API test validates role escalation prevention, duplicate reports and rewards, report ownership/status rules, image rejection, campaigns, scheduling, and admin analytics, with temporary test data cleaned up.

### Final review and verification
The frontend production build passes. Backend syntax and API guard tests pass. Live MongoDB integration tests were run using the configured database and seeded Admin credentials. AI inference itself requires separately configured provider credentials and was not claimed as verified without them.
