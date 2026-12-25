# LifeDrop â€” Share Blood, Save Life

LifeDrop is a blood donation platform that connects blood donors with people who need blood. It provides a simple and secure way to find donors, create blood donation requests, manage donations, and support the community through funding.

## Live Website

- Frontend: https://lifedrop-shareblood-savelife.vercel.app/
- Backend API: https://lifedrop-server-wep8.onrender.com/
- Server Repository: https://github.com/sushamaray/lifedrop-server

## Key Features

- Secure registration and login using Better Auth.
- JWT-based authentication for protected API requests.
- Role-based dashboards for donors, volunteers, and administrators.
- Blood donor search by blood group, district, and upazila.
- Download branded donor search results as a PDF.
- Create, view, edit, and delete blood donation requests.
- Accept donation requests and manage donation status.
- Public listing of pending blood donation requests.
- User profile management with ImageBB profile photo uploads.
- User management with block, unblock, and role promotion.
- Dashboard statistics and donation status visualization.
- Secure funding through SSLCommerz sandbox payment integration.
- Funding history and total funding statistics.
- AI-powered blood donation chatbot using Google Gemini.
- English and Bengali chatbot support.
- Bangladesh district and upazila selection.
- Responsive design for desktop, tablet, and mobile devices.
- Persistent authentication across page reloads.
- Confirmation dialogs, loading states, and error handling.

### PDF Export

Users can download the currently displayed donor search results as a branded PDF report.

The report includes:

- LifeDrop logo and branding.
- Selected blood group, district, and upazila.
- Total matching donors and exported donor count.
- Donor information in tabular format.
- Generation date, page numbers, and website URL.

PDF generation is performed directly in the browser using jsPDF and jsPDF-AutoTable.

Only publicly available donor information is included. The export covers the current results page. Bengali text rendering is not currently supported by the PDF font.

## User Roles

### Donor

- Manage personal profile.
- Search for blood donors.
- Create and manage personal donation requests.
- Accept eligible donation requests.
- Update donation status.
- Contribute funds and view funding history.

### Volunteer

- View dashboard statistics.
- View and filter all blood donation requests.
- Update eligible donation request statuses.

### Administrator

- View dashboard statistics.
- Manage registered users.
- Block and unblock users.
- Promote users to volunteer or administrator.
- Manage all blood donation requests.
- Monitor total funding.

## Technology Stack

| Technology | Purpose |
| --- | --- |
| Next.js | Frontend framework |
| React | User interface |
| TypeScript | Type-safe development |
| Tailwind CSS | Responsive styling |
| Shadcn UI | UI component system |
| Radix UI | Accessible UI primitives |
| Better Auth | Authentication and session management |
| JWT | Protected API authorization |
| MongoDB | Database |
| Express.js | Backend REST API |
| ImageBB | Profile image hosting |
| SSLCommerz | Sandbox payment integration |
| Google Gemini | AI-powered chatbot |
| Vercel | Frontend deployment |
| Render | Backend deployment |

## NPM Packages

### Dependencies

| Package | Version |
| --- | --- |
| next | 16.5.3 |
| react | 19.3.1 |
| react-dom | 19.3.1 |
| better-auth | ^1.7.30 |
| lucide-react | ^1.94.0 |
| radix-ui | ^1.9.1 |
| shadcn | ^4.24.1 |
| class-variance-authority | ^0.7.1 |
| cn | ^0.5.2 |
| tw-animate-css | ^1.5.0 |
| jspdf | ^4.2.1 |
| jspdf-autotable | ^5.0.9 |

### Development Dependencies

- TypeScript
- Tailwind CSS
- @tailwindcss/turbopack
- ESLint
- eslint-config-next
- @types/node
- @types/react
- @types/react-dom

## Environment Variables

Create a `.env.local` file in the client project root.

```env
NEXT_PUBLIC_AUTH_URL=http://localhost:5000
API_URL=http://localhost:5000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

| Variable | Description |
| --- | --- |
| NEXT_PUBLIC_AUTH_URL | Backend API base URL |
| API_URL | Server-side API and authentication proxy destination |
| NEXT_PUBLIC_SITE_URL | Frontend application URL |

Production environment variables must point to the deployed frontend and backend URLs.

## Installation and Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/sushamaray/lifedrop-client.git
cd lifedrop-client
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create the `.env.local` file using the environment variables listed above.

### 4. Start the backend

Follow the setup instructions in the LifeDrop server repository and ensure the backend is running on port 5000.

### 5. Start the frontend

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## Available Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## Authentication Architecture

LifeDrop uses Better Auth for account registration, login, logout, and session management. A same-origin Next.js proxy forwards authentication requests to the Express backend, allowing session cookies to work without relying on third-party cookies.

JWT tokens are used to authorize protected backend API requests. Role-based permissions are enforced by the backend.

## Payment Integration

LifeDrop integrates SSLCommerz in sandbox mode for testing funding transactions. No real payment is required.

Payment verification and funding records are managed by the backend.

## AI Blood Donation Assistant

The integrated AI chatbot provides general information about blood donation eligibility, preparation, donation procedures, and aftercare.

The chatbot provides educational information and does not replace professional medical advice.

---

**LifeDrop â€” Every Drop Gives Hope.**

Share Blood, Save Life.

## Additional UI Enhancements

- Homepage scroll animations using AOS (Animate On Scroll).
- Reduced-motion accessibility support.
- Consistent typography across public pages, forms and dashboards.
- Reusable Back to Home navigation component.
- Consistent LifeDrop branding and taglines.

Additional package: `aos`
Development dependency: `@types/aos`

## Donation Activity Chart

- Interactive daily, weekly and monthly donation charts.
- Real completed donation data from the backend.
- Available in administrator and volunteer dashboards.
- Responsive chart layout with period selection.
- Supports empty states and reduced-motion preferences.
- Integrated with the existing dashboard refresh functionality.
- No additional chart library required.
