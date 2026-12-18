# Smart CRM

A full-featured CRM system built with the MERN stack (MongoDB, Express, React, Node.js) for hackathon demonstration.

## Features

### Core CRM
- **Deals Pipeline**: Kanban board and list view for opportunities
- **Leads Management**: Separate lead tracking with Lead Inbox
- **Contacts & Companies**: Party master with linking
- **Activities**: Calls, emails, meetings, tasks, follow-ups, notes
- **My Day Dashboard**: Personal productivity view with KPIs

### Communication
- **Email Integration**: Send emails from deals with SMTP configuration
- **WhatsApp Links**: Quick wa.me links to contacts
- **Templates**: Email and WhatsApp templates with merge fields

### Automation & Intelligence
- **Lead Scoring**: Rule-based scoring system
- **Automation Rules**: Trigger-based workflows
- **Stage Tasks**: Automatic activity planning per stage

### Reporting
- **Dashboard**: Pipeline overview with charts
- **Reports**: Funnel, win/loss, leaderboard, sources
- **Team Performance**: Sales team analytics

## Tech Stack

- **Frontend**: React 18, Vite, TailwindCSS, React Query, React Router, Recharts, dnd-kit
- **Backend**: Node.js, Express, MongoDB, Mongoose, JWT Authentication
- **Tools**: Nodemailer (email), Multer (uploads)

## Project Structure

```
smart-crm/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Page components
│   │   ├── features/       # Feature modules
│   │   ├── hooks/          # Custom React hooks
│   │   ├── services/       # API services
│   │   ├── stores/         # State management
│   │   └── utils/          # Utilities
│   └── ...
├── server/                 # Express backend
│   ├── src/
│   │   ├── config/         # Configuration
│   │   ├── middleware/     # Express middleware
│   │   ├── models/         # Mongoose models
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   └── utils/          # Utilities
│   └── ...
└── ...
```

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repo-url>
cd smart-crm
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example server/.env
# Edit server/.env with your settings
```

4. Seed the database (optional):
```bash
npm run seed
```

5. Start development servers:
```bash
npm run dev
```

The client runs on http://localhost:5173
The server runs on http://localhost:5000

### Demo Credentials

After seeding:
- **Admin**: admin@smartcrm.com / admin123
- **Sales Rep**: john@smartcrm.com / sales123

## API Documentation

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Deals
- `GET /api/deals` - List deals (with filters)
- `GET /api/deals/:id` - Get deal details
- `POST /api/deals` - Create deal
- `PUT /api/deals/:id` - Update deal
- `DELETE /api/deals/:id` - Soft delete deal
- `POST /api/deals/:id/transition` - Change stage
- `POST /api/deals/:id/convert` - Convert lead to opportunity

### Activities
- `GET /api/activities` - List activities
- `POST /api/activities` - Create activity
- `PUT /api/activities/:id` - Update activity
- `POST /api/activities/:id/complete` - Mark complete

### More endpoints documented in server/README.md

## License

MIT
