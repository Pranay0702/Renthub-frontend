# RentHub Frontend

Web app for RentHub, a rental platform for students in Nepal. Students search for homes on a map, take 360° tours, book, sign the lease and pay monthly rent. Landlords manage their listings and tenants, and administrators moderate the platform.

![RentHub home page](docs/images/home.jpg)

| Looking for | Go to |
|---|---|
| Pictures of every part | [Screenshots](#screenshots) |
| Wireframes and designs | [Design process](#design-process) |
| How the parts fit together | [User journeys](#user-journeys), [pages](#pages), [architecture](#architecture) |
| Setup | [Getting started](#getting-started) |
| API, database diagrams and charts | [RentHub-backend](https://github.com/Pranay0702/RentHub-backend) |
| Requirements | [SRS](https://github.com/Pranay0702/RentHub-backend/blob/HEAD/docs/SRS.md) |

## Features

**Students**
- Search by filters, by college, or by moving the map, with rents shown on the pins
- Saved searches, with an alert when a new home matches
- 360° virtual tours, and visits in person booked online
- Booking requests, lease signing and monthly rent by eSewa, Khalti or cash
- Saved homes, recommendations and roommate matching

**Landlords**
- Listings with photos, tours, video, rooms and house rules
- Visit and booking requests, tenants, vacate notices and payments
- Dashboard with views, requests and income

**Administrators**
- Identity verification, listing moderation, user accounts and complaints

Students and landlords can also message each other and receive notifications.

## Screenshots

The people, listings and payments shown are sample data.

### Finding a home

**Search on the map.** The pins show the monthly rent, and moving the map updates the list.

![Search page with a list of homes and a map](docs/images/search-map.jpg)

**Listing page and 360° tour**

| Listing | 360° tour |
|---|---|
| ![Listing](docs/images/property-detail.jpg) | ![360° tour](docs/images/tour-360.jpg) |

| Booking request | Saved homes |
|---|---|
| ![Booking request](docs/images/booking-form.jpg) | ![Saved homes](docs/images/favorites.jpg) |

| Visits | Saved searches |
|---|---|
| ![Visits](docs/images/visits.jpg) | ![Saved searches](docs/images/saved-searches.jpg) |

### Living there

| Booking and monthly rent | Lease agreement |
|---|---|
| ![Booking and monthly rent](docs/images/student-bookings.jpg) | ![Lease agreement](docs/images/lease.jpg) |

| Payment history | Messages |
|---|---|
| ![Payment history](docs/images/student-payments.jpg) | ![Messages](docs/images/messages.jpg) |

| Student dashboard | Roommate finder |
|---|---|
| ![Student dashboard](docs/images/student-dashboard.jpg) | ![Roommate finder](docs/images/roommates.jpg) |

| Notifications | Profile |
|---|---|
| ![Notifications](docs/images/notifications.jpg) | ![Profile](docs/images/profile.jpg) |

### Landlords

| Dashboard | Listings and requests |
|---|---|
| ![Dashboard](docs/images/landlord-dashboard.jpg) | ![Listings and requests](docs/images/landlord-listings.jpg) |

| Booking requests | Payments received |
|---|---|
| ![Booking requests](docs/images/landlord-bookings.jpg) | ![Payments received](docs/images/landlord-payments.jpg) |

| Visit requests | New listing |
|---|---|
| ![Visit requests](docs/images/landlord-visits.jpg) | ![New listing](docs/images/listing-form.jpg) |

### Administrators

| Overview | Identity verification |
|---|---|
| ![Overview](docs/images/admin-dashboard.jpg) | ![Identity verification](docs/images/admin-verifications.jpg) |

| Listing moderation | User accounts |
|---|---|
| ![Listing moderation](docs/images/admin-listings.jpg) | ![User accounts](docs/images/admin-users.jpg) |

### Accounts

| Get started | Log in | Register |
|---|---|---|
| ![Get started](docs/images/get-started.jpg) | ![Log in](docs/images/login.jpg) | ![Register](docs/images/register.jpg) |

### On a phone

| Home | Map search | Listing | Bookings |
|---|---|---|---|
| ![Home](docs/images/mobile-home.jpg) | ![Map search](docs/images/mobile-search.jpg) | ![Listing](docs/images/mobile-detail.jpg) | ![Bookings](docs/images/mobile-bookings.jpg) |

## Design process

Each page started as a wireframe, then became a Figma design, and then the finished page. Some details changed on the way. For example, the colours are new, and Google login was left out.

| Page | Wireframe | Figma design | Finished page |
|---|---|---|---|
| Home | ![Home wireframe](docs/images/wireframes/home.jpg) | ![Home design](docs/images/designs/home.jpg) | ![Home page](docs/images/home.jpg) |
| Log in | ![Log in wireframe](docs/images/wireframes/login.jpg) | ![Log in design](docs/images/designs/login.jpg) | ![Log in page](docs/images/login.jpg) |
| Register | ![Register wireframe](docs/images/wireframes/register.jpg) | ![Register design](docs/images/designs/register.jpg) | ![Register page](docs/images/register.jpg) |
| Search | ![Search wireframe](docs/images/wireframes/search.jpg) | ![Search design](docs/images/designs/search.jpg) | ![Search page](docs/images/search-map.jpg) |
| Listing | ![Listing wireframe](docs/images/wireframes/listing.jpg) | ![Listing design](docs/images/designs/listing.jpg) | ![Listing page](docs/images/property-detail.jpg) |
| Student dashboard | ![Student dashboard wireframe](docs/images/wireframes/student-dashboard.jpg) | ![Student dashboard design](docs/images/designs/student-dashboard.jpg) | ![Student dashboard page](docs/images/student-dashboard.jpg) |
| Landlord dashboard | ![Landlord dashboard wireframe](docs/images/wireframes/landlord-dashboard.jpg) | ![Landlord dashboard design](docs/images/designs/landlord-dashboard.jpg) | ![Landlord dashboard page](docs/images/landlord-dashboard.jpg) |
| Bookings | ![Bookings wireframe](docs/images/wireframes/bookings.jpg) | ![Bookings design](docs/images/designs/bookings.jpg) | ![Bookings page](docs/images/student-bookings.jpg) |
| Messages | ![Messages wireframe](docs/images/wireframes/messages.jpg) | ![Messages design](docs/images/designs/messages.jpg) | ![Messages page](docs/images/messages.jpg) |
| Notifications | ![Notifications wireframe](docs/images/wireframes/notifications.jpg) | ![Notifications design](docs/images/designs/notifications.jpg) | ![Notifications page](docs/images/notifications.jpg) |
| Saved homes | ![Saved homes wireframe](docs/images/wireframes/favorites.jpg) | ![Saved homes design](docs/images/designs/favorites.jpg) | ![Saved homes page](docs/images/favorites.jpg) |
| Profile | ![Profile wireframe](docs/images/wireframes/profile.jpg) | ![Profile design](docs/images/designs/profile.jpg) | ![Profile page](docs/images/profile.jpg) |
| New listing | ![New listing wireframe](docs/images/wireframes/add-property.jpg) | ![New listing design](docs/images/designs/add-property.jpg) | ![New listing page](docs/images/listing-form.jpg) |

## User journeys

### Student

```mermaid
flowchart TB
    A[Search] --> B[Listing and 360° tour]
    A --> K[Save the search]
    K -->|New home alert| B
    B --> V[Visit the home]
    V --> D
    B --> C[Message the landlord]
    B --> D[Request a booking]
    C --> D
    D --> E{Landlord decides}
    E -->|Approved| F[Sign the lease]
    E -->|Rejected| A
    F --> G[Pay rent each month]
    G --> H[Move out]
    H --> I[Leave a review]
```

Rent can also be paid before the lease is signed, and a review can be written any time after approval.

### Landlord

```mermaid
flowchart TB
    A[Register] --> B[Submit identity document]
    A --> C[Create a listing]
    C --> D[Add photos, tours and rooms]
    D --> V[Answer visit requests]
    D --> E[Receive requests]
    V --> E
    E --> F{Decide}
    F -->|Approve| G[Sign the lease]
    F -->|Reject| E
    G --> H[Receive monthly rent]
    H --> I[Give notice or lease ends]
    I --> E
```

## Pages

```mermaid
flowchart TB
    R[RentHub]
    R --> P[Everyone]
    R --> S[Student]
    R --> L[Landlord]
    R --> A[Administrator]
    P --> P1["Home<br/>Search<br/>Listing<br/>Log in and register<br/>Password reset"]
    S --> S1["Dashboard<br/>Bookings<br/>Visits<br/>Payments<br/>Saved homes<br/>Saved searches<br/>Roommates"]
    L --> L1["Dashboard<br/>Listing form<br/>Booking requests<br/>Visits<br/>Payments"]
    A --> A1["Overview<br/>Verifications<br/>Users<br/>Listings<br/>Bookings<br/>Complaints"]
    S & L --> C["Shared<br/>Messages<br/>Notifications<br/>Profile<br/>Lease"]
```

## Architecture

```mermaid
flowchart LR
    U([User]) --> P["Pages<br/>src/modules"]
    P --> K["Shared components<br/>src/shared"]
    P --> S["Services<br/>src/services"]
    S --> X["HTTP client<br/>src/api, adds the JWT"]
    X -->|"/api"| B[RentHub backend]
    P --> M["Leaflet<br/>OpenStreetMap"]
    P --> V["Pannellum<br/>360° tours"]
```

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
| `npm test` | Run the tests in `src/tests` |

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
| `src/tests` | Tests |

Conventions used throughout:

- A page loads data and holds state. Its parts are in a `components` folder, or one named after the task, next to `pages`
- Pages never call the API directly, only through `src/services`
- Dialogs use `shared/components/Dialog`, and questions use `useConfirm()`
- Run `npm run lint` and `npm test` before each commit. GitHub runs both on every push
