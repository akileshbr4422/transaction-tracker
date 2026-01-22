# Transaction Tracking Website

A full-stack web application for tracking financial transactions with authentication, categories, reports, and data export.

## Features

- User authentication (register, login, logout)
- Transaction management (add, edit, delete, search, filter)
- Category management with custom colors
- Reports and analytics (summary, category breakdown, timeline)
- CSV export functionality
- Responsive design

## Tech Stack

- **Backend**: Python Flask, PostgreSQL, JWT authentication
- **Frontend**: Vanilla JavaScript, HTML, CSS

## Setup Instructions

### Prerequisites

- Python 3.8+
- PostgreSQL 12+
- pip

### Installation

1. Create a virtual environment:
```bash
python -m venv venv
```

2. Activate the virtual environment:
```bash
# Windows
venv\Scripts\activate

# Linux/Mac
source venv/bin/activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Set up PostgreSQL database:
```bash
createdb transaction_tracker
```

5. Copy `.env.example` to `.env` and update with your database credentials:
```bash
cp .env.example .env
```

6. Initialize the database:
```bash
python -c "from backend.app import app, db; app.app_context().push(); db.create_all()"
```

7. Run the Flask server:
```bash
python backend/app.py
```

8. **IMPORTANT**: Access the application through the Flask server at:
   - Open your browser and go to: `http://localhost:5000`
   - **DO NOT** open `frontend/index.html` directly (file:// protocol) as this will cause CORS errors

## Troubleshooting

### "Failed to fetch" or "Cannot connect to server" Error

If you see this error when trying to register or login:

1. **Make sure the Flask server is running**: Check that you see "Running on http://0.0.0.0:5000" in your terminal
2. **Access through Flask server**: Always use `http://localhost:5000` in your browser, not the HTML file directly
3. **Check database connection**: Ensure PostgreSQL is running and the DATABASE_URL in `.env` is correct
4. **Check port**: Make sure port 5000 is not being used by another application

## Project Structure

```
track/
├── backend/          # Flask API
├── frontend/         # Vanilla JS frontend
├── requirements.txt  # Python dependencies
└── README.md         # This file
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user

### Transactions
- `GET /api/transactions` - List transactions
- `POST /api/transactions` - Create transaction
- `GET /api/transactions/:id` - Get transaction
- `PUT /api/transactions/:id` - Update transaction
- `DELETE /api/transactions/:id` - Delete transaction
- `GET /api/transactions/export` - Export as CSV

### Categories
- `GET /api/categories` - List categories
- `POST /api/categories` - Create category
- `PUT /api/categories/:id` - Update category
- `DELETE /api/categories/:id` - Delete category

### Reports
- `GET /api/reports/summary` - Summary statistics
- `GET /api/reports/by-category` - Spending by category
- `GET /api/reports/timeline` - Transactions over time
