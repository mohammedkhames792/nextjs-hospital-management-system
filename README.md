# MediCore — Next.js Hospital Management System

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmohammedkhames792%2Fnextjs-hospital-management-system)

[![Repository](https://img.shields.io/badge/Repository-GitHub-181717?style=flat&logo=github)](https://github.com/mohammedkhames792/nextjs-hospital-management-system)
[![Next.js](https://img.shields.io/badge/Next.js-App%20Router-000000?style=flat&logo=nextdotjs)](https://nextjs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-Styling-06B6D4?style=flat&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

<!-- After deploying, add your live link here, e.g.:
[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=flat&logo=vercel)](https://your-app.vercel.app)
-->

A modern, frontend-only hospital administration and healthcare dashboard platform built with **Next.js (App Router)**, **TypeScript (Strict Mode)**, **Tailwind CSS**, **Zustand**, **TanStack Query**, **React Hook Form**, **Zod**, **Recharts**, **React Day Picker**, **Framer Motion**, **Lucide React**, **Sonner**, and **date-fns**.

Crafted around a dark-first healthcare SaaS palette (`#080D1A` background, `#0D1424` sidebar, `#111C30` cards, `#6366F1` primary indigo, `#8B5CF6` violet, `#22D3EE` cyan, and `#10B981` medical green accents) with optional Light Mode support, **MediCore** simulates patient management, doctor directories, appointment scheduling with conflict checks, departments, bed occupancy, medical records, staff, billing, and analytics—persisted locally via `localStorage` with no database or external auth services.

---

## Table of Contents

- [Live Demo](#live-demo)
- [Demo Access](#demo-access)
- [Screenshots & Preview](#screenshots--preview)
- [Key Highlights & Architecture Principles](#key-highlights--architecture-principles)
- [Tech Stack](#tech-stack)
- [Features Overview](#features-overview)
- [Project Structure](#project-structure)
- [Zustand Stores & Persistence](#zustand-stores--persistence)
- [Getting Started](#getting-started)
- [Deploying to Vercel](#deploying-to-vercel)
- [Author](#author)

---
## Live demo

[Open the live demo](https://nextjs-hospital-management-system.vercel.app/)

## Demo Access

Sign in with the built-in **Demo Account** on the Login screen to explore preloaded patients, doctors, appointments, beds, medical records, and analytics immediately.

| Email | Password |
| :--- | :--- |
| `demo@medicore.app` | `Demo@1234` |

You can also create your own local account on the Register screen. Use **Profile & settings → Reset demo data** at any time to restore the original dataset.

---

## Screenshots & Preview

| Hospital Overview & KPIs | Patients, Doctors & Appointments |
| :---: | :---: |
| ![Hospital Overview](./public/screenshots/hospital-overview.png) | ![Patients & Appointments](./public/screenshots/patients-appointments.png) |

| Bed Occupancy & Medical Records | Billing, Staff & Analytics Reports |
| :---: | :---: |
| ![Beds & Medical Records](./public/screenshots/beds-records.png) | ![Billing & Reports](./public/screenshots/billing-reports.png) |

---

## Key Highlights & Architecture Principles

- **100% Frontend & Browser-Persisted:** No database, no backend logic, and no external auth providers (the only server route is a static `/api/health` liveness probe). All simulated clinical/admin records, appointments, bed assignments, invoices, and preferences persist locally in `localStorage`.
- **Interconnected Healthcare Data & Validation:** Patients, doctors, departments, appointments, beds, medical records, and invoices stay linked with frontend conflict checks (preventing double-booked doctor time slots), referential-integrity guards, and dynamic KPI/chart updates.
- **Hydration-Safe State Management:** Modular Zustand stores with SSR-safe hydration guards isolate Auth, Patients, Doctors, Appointments, Departments, Beds, Medical Records, Staff, Billing, and UI Preferences without overwriting saved data.
- **Strict TypeScript & Schema Validation:** End-to-end TypeScript models paired with `zod`, `react-hook-form`, `date-fns`, and `react-day-picker` for complex forms, calendars, and reliable CRUD workflows.
- **Accessible & Responsive by Design:** Keyboard-friendly dialogs (focus trap, focus restore, Escape handling), skip link, labelled form errors, reduced-motion support, tables that turn into compact cards on phones, and a light/dark theme applied before first paint.

---

## Tech Stack

| Category | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js 16 (App Router) | Route structure, protected dashboard routes, layout composition |
| **Language** | TypeScript (Strict Mode) | Type-safe healthcare models, relational IDs, and store contracts |
| **Styling** | Tailwind CSS 4 | Dark-first medical SaaS tokens, light/dark modes, responsive layouts |
| **Global State** | Zustand | Domain stores, cross-module consistency, and `localStorage` persistence |
| **Async & Data Layer** | TanStack Query | Controlled simulated async states and query coordination |
| **Forms & Validation** | React Hook Form + Zod | Patient/doctor/appointment/invoice forms and schema validation |
| **Charts & Calendars** | Recharts & React Day Picker | Admissions, appointments, revenue, bed analytics, and date selection |
| **Dates, Motion & UI** | date-fns, Framer Motion, Lucide React, Sonner | Date formatting, smooth transitions, icons, and toast notifications |
| **Typography** | Inter (self-hosted via Fontsource) | Consistent typography on every device, no external font requests |

---

## Features Overview

### 1. Simulated Authentication & Hospital Dashboard Shell
- **Auth Views:** Login, Register, and simulated Forgot Password flow with show/hide password toggles, validation, **Remember Me**, persistent session state, protected routes, profile/avatar management, and a **Demo Account**.
- **Dashboard Layout & Overview:** Collapsible sidebar, mobile navigation, top bar with global search (`Ctrl/⌘ K`), breadcrumb navigation, notification center, theme switcher (Dark / Light), and user profile dropdown; displays Total Patients, Total Doctors, Today's Appointments, Available/Occupied Beds, Total Departments, Monthly Revenue, and admission/appointment/revenue/department charts.
- > **Simulation & Privacy Note:** All authentication, patient profiles, medical histories, and billing records are **fictional frontend simulations** for portfolio demonstration—never use client-side auth storage for real production security or store real patient data.

### 2. Patients, Doctors, Appointments & Departments
- **Patient & Doctor Management:** Full CRUD, search, filtering, sorting, and pagination across patient profiles (simulated medical history, allergies, medications, visits, records, doctor notes) and doctor profiles (availability, department, specialization, experience, appointment stats).
- **Appointment Scheduling:** Calendar and list views, status management (`Scheduled`, `Confirmed`, `Completed`, `Cancelled`, `No Show`), and frontend validation preventing conflicting appointments for the same doctor and time slot.
- **Departments:** Manage hospital units (`Cardiology`, `Neurology`, `Pediatrics`, `Emergency`, `Orthopedics`, `Radiology`, `General Surgery`, `Internal Medicine`, `Intensive Care Unit`) with assigned doctors, patient counts, and status indicators.

### 3. Beds, Medical Records, Staff, Billing & Reports
- **Bed & Room Management:** Track bed availability and occupancy (`Available`, `Occupied`, `Reserved`, `Maintenance`), assign or discharge patients, filter by department or availability, and view occupancy indicators.
- **Medical Records & Staff:** Browse simulated diagnoses, treatments, medications, lab results, doctor notes, and timelines with search/filtering, plus staff management across doctors, nurses, receptionists, technicians, and administrative roles.
- **Billing & Analytics Reports:** Create, edit, and export invoices (`Paid`, `Pending`, `Partially Paid`, `Overdue`), track revenue metrics, and explore interactive Recharts reports (`Last 7 Days`, `Last 30 Days`, `Last 90 Days`, `This Year`) with CSV export (UTF-8 with BOM, spreadsheet-formula safe).

---

## Project Structure

```text
src/
├── app/                  # Next.js App Router: (auth) and (dashboard) route groups, 404, error boundary, /api/health
├── components/           # Shared UI primitives (buttons, fields, modal, data table), shell layout, charts, providers
├── features/             # Feature modules (dashboard, patients, doctors, appointments, departments, beds, records, staff, billing, reports, profile, auth)
├── hooks/                # Custom hooks (directory lookups, hospital stats, notifications, simulated actions, dialog behaviour)
├── stores/               # Zustand stores (auth, patients, doctors, appointments, departments, beds, records, staff, billing, activity, ui)
├── lib/                  # Mock seed data, analytics/billing helpers, CSV + invoice exporters, validation schemas, utilities
├── services/             # Domain operations with integrity rules (conflict checks, cascades) and demo-data maintenance
├── types/                # Strict TypeScript interfaces for patients, doctors, appointments, beds, billing
└── constants/            # Navigation, status/tone styles, domain enums (roles, statuses, time slots, service catalog)
```

---

## Zustand Stores & Persistence

| Store | Responsibilities | Persisted in `localStorage` |
| :--- | :--- | :--- |
| **Authentication Store** | Session state, Remember Me, user profile & avatar, route guard state | Yes |
| **Patients & Doctors Stores** | Patient/doctor CRUD, search/filters/pagination, linked profile & visit data | Yes |
| **Appointments & Departments Stores** | Appointments (calendar/list, status, conflict checks) and hospital departments | Yes |
| **Beds & Medical Records Stores** | Bed occupancy/assignments/discharges and simulated clinical records/timelines | Yes |
| **Staff & Billing Stores** | Staff directory/roles and patient invoices/payment statuses/revenue state | Yes |
| **UI Preferences Store** | Theme (`dark` / `light`), sidebar collapse, notification read state | Yes |

All stores initialize safely with realistic, interconnected mock data and hydration guards so browser refreshes preserve changes without hydration mismatches or overwriting existing data.

---

## Getting Started

### Prerequisites
- **Node.js** v20.9 or newer (required by Next.js 16)
- **npm**, **pnpm**, or **yarn**

### Installation & Local Development

```bash
# 1. Clone the repository
git clone https://github.com/mohammedkhames792/nextjs-hospital-management-system.git

# 2. Navigate into the project directory
cd nextjs-hospital-management-system

# 3. Install dependencies
npm install

# 4. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. No environment variables are required.

### Quality Checks & Build

```bash
# Type-check with TypeScript
npm run typecheck

# Run ESLint
npm run lint

# Build for production
npm run build

# Serve the production build locally
npm run start
```

---

## Deploying to Vercel

The project needs no environment variables or database, so deployment is a one-step import:

1. Push the repository to GitHub.
2. Open [vercel.com/new](https://vercel.com/new), import the repository, and keep the detected **Next.js** preset.
3. Click **Deploy**. Add the resulting URL to the badge placeholder at the top of this file.

Or use the **Deploy with Vercel** button above to clone and deploy in one go.

---

## Author

**Mohamed Khamis** — Front-End Developer

[![GitHub](https://img.shields.io/badge/GitHub-Account-181717?style=flat&logo=github)](https://github.com/mohammedkhames792)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Profile-0A66C2?style=flat&logo=linkedin)](https://www.linkedin.com/in/mohamed-khamis-b50485270/)
