# SaaS CRM System

A full-stack SaaS CRM system with Flask backend and React frontend.

## Documentation

-  requirements specification: [docs/gereksinimler-tr.md](docs/gereksinimler-tr.md)

## Features

- User authentication with JWT
- Role-based access control (Admin + Customer)
- Meeting scheduling
- Messaging system
- Customer segmentation
- Admin dashboard
- Customer registration/login/profile panel
- Automatic customer analytics (event-driven + recompute ready)

## Backend Setup

1. Navigate to backend directory:
   ```bash
   cd backend
   ```

# CRM.2
   ```

2. Install dependencies:
   ```bash
   # CRM.2

   Full-stack CRM application with a Flask backend and React frontend.

   ## Features

   - JWT authentication
   - Role-based access control for admin and customer users
   - Customer registration, login, and profile management
   - Admin dashboard and customer management
   - Meetings and messaging modules
   - Customer segmentation and KPI metrics
   - Email sending for admin workflows

   ## Project Structure

   - backend/ - Flask API, models, services, migrations
   - frontend/ - React + Vite application

   ## Backend Setup

   1. Go to the backend folder:
      ```bash
      cd backend
      ```

   2. Install dependencies:
      ```bash
      pip install -r requirements.txt
      ```

   3. Create backend/.env:
      ```env
      FLASK_ENV=development
      SECRET_KEY=your-secret-key
      DATABASE_URL=sqlite:///crm.db
      JWT_SECRET_KEY=your-jwt-secret

      MAIL_ENABLED=true
      MAIL_SIMULATE=false
      MAIL_SERVER=smtp.gmail.com
      MAIL_PORT=587
      MAIL_USE_TLS=true
      MAIL_USERNAME=your-gmail-address@gmail.com
      MAIL_PASSWORD=your-16-character-gmail-app-password
      MAIL_DEFAULT_SENDER=your-gmail-address@gmail.com

      ADMIN_CONTACT_EMAIL=your-gmail-address@gmail.com
      ```

   4. Run database migrations:
      ```bash
      flask db upgrade
      ```

   5. Start the backend:
      ```bash
      /Users/gul/Desktop/projects/CRM.2/.venv/bin/python run.py
      ```

   The API runs on `http://localhost:5000` by default.

   ## Frontend Setup

   1. Go to the frontend folder:
      ```bash
      cd frontend
      ```

   2. Install dependencies:
      ```bash
      npm install
      ```

   3. Start the frontend:
      ```bash
      npm run dev
      ```

   The UI runs on `http://localhost:5173` by default.

   ## Authentication

   - Admin login: `/login`
   - Customer login: `/customer/login`
   - Customer registration: `/customer/register`

   ## Main API Endpoints

   ### Auth
   - `POST /api/auth/login` - Admin login
   - `POST /api/customer/auth/login` - Customer login
   - `POST /api/customer/auth/register` - Customer registration

   ### Customers
   - `GET /api/admin/customers` - List customers
   - `GET /api/customer/profile` - Get customer profile
   - `PUT /api/customer/profile` - Update customer profile
   - `PUT /api/customer/change-password` - Change password

   ### Email
   - `POST /api/email/send-bulk` - Send bulk email to selected customers
   - `POST /api/email/send-single` - Send email to one customer
   - `POST /api/contact/send` - Customer contact message to admin

   ### Admin
   - `GET /api/admin/users` - List users
   - `GET /api/admin/meetings` - List meetings
   - `PUT /api/admin/meetings/<id>/approve` - Approve meeting
   - `PUT /api/admin/meetings/<id>/cancel` - Cancel meeting
   - `GET /api/admin/messages` - List messages
   - `PUT /api/admin/messages/<id>/respond` - Respond to message
   - `POST /api/admin/kpi/recompute-metrics` - Recompute metrics

   ## Mail Configuration

   For real Gmail SMTP sending:

   1. Enable 2-Step Verification on your Google account.
   2. Create an App Password.
   3. Put that password into `MAIL_PASSWORD`.
   4. Set `MAIL_SIMULATE=false`.

   If you leave `MAIL_SIMULATE=true`, the app will simulate sending instead of using SMTP.

   ## Demo Accounts

   - Admin: use the admin account defined in the database seed or existing user table
   - Customer: register from `/customer/register`

   ## Notes

   - Meeting records are stored in `backend/app/models/meeting.py`.
   - Customer and admin email logs are stored in the database.
   - Customer analytics are recalculated automatically from events.

   ## Development

   - Backend source: backend/app/
   - Frontend source: frontend/src/
   - Database models: backend/app/models/
   - Email logic: backend/app/services/
   - Admin pages: frontend/src/pages/admin/
   - Customer pages: frontend/src/pages/customer/