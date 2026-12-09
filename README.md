# BananaQuest Pro

A full-stack interactive quiz and leaderboard web application built with **Vanilla JavaScript**, **PHP 8 (MVC & REST API)**, and **MySQL**. Engineered with strict type declarations, prepared SQL statements, token-based session authentication, and normalized relational database design.

## Key Features

* **Authentication & Security:** User registration and login using `password_hash()`, SHA-256 session tokens, and brute-force lockout protection (`failed_logins` tracking).
* **Quiz Engine & Scoring:** Real-time game sessions with score calculation, streak tracking, and persistent user preferences.
* **Leaderboard & Achievements:** Indexed SQL queries (`idx_best_score`) for ranked leaderboards and a relational achievement unlock system.
* **MVC & REST Architecture:** Decoupled `frontend/` client communicating with modular `backend/api/` endpoints, data models, and standardized JSON responses (`json_ok` / `json_error`).

## Tech Stack

* **Frontend:** HTML5, CSS3, Vanilla JavaScript (Fetch API)
* **Backend:** PHP 8+ (Strict Types), Singleton PDO Pattern, RESTful JSON API
* **Database:** MySQL / MariaDB (InnoDB, Foreign Keys, Indexed Queries)
* **Server & Tools:** Apache (`.htaccess`), XAMPP, Git, GitHub

## Project Architecture

```text
bananaquest-pro/
├── backend/
│   ├── api/          # REST endpoints (auth.php, game.php, settings.php, stats.php)
│   ├── config/       # CORS configuration & Singleton PDO database connection
│   ├── models/       # Data access & business logic models
│   └── utils/        # Standardized JSON responses & security helpers
├── database/
│   ├── schema.sql    # Normalized relational database schema
│   └── bananaquest_pro.sql
├── docs/             # API specifications, schema docs & UML diagrams
├── frontend/
│   ├── assets/       # Static media & icons
│   ├── index.html    # Main application UI
│   ├── script.js     # Client-side state, API integration & game loop
│   └── style.css     # Application styling
├── .env.example      # Environment configuration template
└── .htaccess         # Apache URL rewriting & security rules
```

## Local Setup (XAMPP)

1. **Clone the repository** into your XAMPP `htdocs` folder:
   ```bash
   cd C:\xampp\htdocs
   git clone [https://github.com/kaflesafal567/bananaquest-pro.git](https://github.com/kaflesafal567/bananaquest-pro.git)
   ```
2. **Import the database:**
   * Start **Apache** and **MySQL** in the XAMPP Control Panel.
   * Open `http://localhost/phpmyadmin`, create a database named `bananaquest_pro`, and import `database/schema.sql`.
3. **Configure environment:**
   * Copy `.env.example` to `.env` and update your local database credentials if needed (default: `root` with an empty password).
4. **Run the application:**
   * Open `http://localhost/bananaquest-pro/frontend/` in your browser.

## Author

**Safal Kafle**  
GitHub: [@kaflesafal567](https://github.com/kaflesafal567)
