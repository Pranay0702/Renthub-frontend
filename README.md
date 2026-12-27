# RentHub Frontend

Web app for RentHub, a rental platform for students in Nepal. Students search for homes on a map, take 360° tours, book, sign the lease and pay monthly rent. Landlords manage their listings and tenants, and administrators moderate the platform.

It needs the API from [RentHub-backend](https://github.com/Pranay0702/RentHub-backend).

## Features

**Students**
- Search by filters, by college, or by moving the map, with rents shown on the pins
- 360° virtual tours
- Booking requests, lease signing and monthly rent by eSewa or cash
- Saved homes, recommendations and roommate matching

**Landlords**
- Listings with photos, tours, video, rooms and house rules
- Booking requests, tenants, vacate notices and payments
- Dashboard with views, requests and income

**Administrators**
- Identity verification, listing moderation, user accounts and complaints

Students and landlords can also message each other and receive notifications.

## Built with

React 19, Vite 8, React Router 7, Axios, Bootstrap 5, Leaflet with OpenStreetMap, Pannellum, Recharts and Framer Motion.

## Getting started

You need Node.js 20.19+ or 22.12+, and the backend running on port 8080.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build for production into `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Check the code with ESLint |

## Settings

Both are optional. Put them in a `.env` file, which is not committed.

| Variable | Purpose |
|---|---|
| `BACKEND_URL` | Backend used by the development server. Default: `http://localhost:8080` |
| `VITE_API_URL` | API address used by the app. Default: `/api`. Set it when the API is hosted on another domain |

## Project structure

| Folder | Contents |
|---|---|
| `src/modules` | Pages and components for each feature |
| `src/services` | All calls to the API |
| `src/shared` | Components and helpers used by several features |
| `src/api` | HTTP client and session handling |
| `src/styles` | Theme |
