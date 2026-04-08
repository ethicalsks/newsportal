# 📰 ThePress — News Web Portal
### BCA Final Year Project | React + Node.js + Express + MySQL

---

## 🚀 HOW TO RUN (Step by Step)

### Prerequisites (Install these first)
- [Node.js](https://nodejs.org) v18+ 
- [MySQL](https://dev.mysql.com/downloads/) or XAMPP/WAMP
- [Git](https://git-scm.com) (optional)

---

### STEP 1 — Setup the Database

1. Open **phpMyAdmin** or **MySQL Workbench**
2. Run the `database.sql` file found in the root folder
3. This creates the `news_portal` database with all tables
4. Default admin account is created automatically:
   - **Email:** admin@newsportal.com  
   - **Password:** admin@123

---

### STEP 2 — Setup the Backend

```bash
cd backend
npm install
```

Edit `.env` file if needed (change DB password):
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=        ← put your MySQL password here (blank if none)
DB_NAME=news_portal
JWT_SECRET=news_portal_super_secret_jwt_key_2024
PORT=5000
CLIENT_URL=http://localhost:3000
```

Start backend:
```bash
npm run dev
```

✅ Backend runs at: http://localhost:5000

---

### STEP 3 — Setup the Frontend

Open a **new terminal**:
```bash
cd frontend
npm install
npm start
```

✅ Frontend runs at: http://localhost:3000

---

## 👥 User Roles & Access

| Role     | Login                        | Password  | Can Do |
|----------|------------------------------|-----------|--------|
| Admin    | admin@newsportal.com         | admin@123 | Full control — approve/reject articles, manage users, comments, categories |
| Reporter | Register with "Reporter" role | your own  | Write & submit articles, manage own articles |
| User     | Register with "User" role     | your own  | Read, like, comment, share articles |

---

## 📁 Project Structure

```
news-portal/
├── database.sql              ← Run this first!
├── backend/
│   ├── .env                  ← Configure DB here
│   ├── server.js             ← Express entry point
│   ├── config/db.js          ← MySQL connection
│   ├── middleware/
│   │   ├── auth.js           ← JWT authentication
│   │   └── upload.js         ← Image upload (Multer)
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── articleController.js
│   │   ├── commentController.js
│   │   └── miscController.js
│   ├── routes/index.js       ← All API routes
│   └── uploads/              ← Uploaded images stored here
└── frontend/
    └── src/
        ├── App.js            ← Routes
        ├── index.css         ← Global styles
        ├── context/
        │   └── AuthContext.js
        ├── utils/api.js      ← Axios config
        ├── components/
        │   ├── Navbar.js
        │   └── NewsCard.js
        └── pages/
            ├── Home.js
            ├── ArticlePage.js
            ├── Auth.js       ← Login + Register
            ├── ReporterDashboard.js
            └── AdminDashboard.js
```

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user/reporter |
| POST | /api/auth/login | Login |
| GET  | /api/auth/me | Get current user |

### Articles
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | /api/articles | List published articles (filter, search, paginate) |
| GET  | /api/articles/featured | Featured articles for homepage |
| GET  | /api/articles/:slug | Single article detail |
| POST | /api/articles | Create article (reporter/admin) |
| PUT  | /api/articles/:id | Update article |
| DELETE | /api/articles/:id | Delete article |
| GET  | /api/reporter/articles | My articles (reporter) |
| GET  | /api/admin/articles | All articles (admin) |
| PATCH | /api/admin/articles/:id/status | Approve/Reject (admin) |

### Comments, Likes, Shares
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | /api/articles/:id/comments | Get comments |
| POST | /api/articles/:id/comments | Post comment |
| DELETE | /api/comments/:id | Delete comment |
| POST | /api/articles/:id/like | Toggle like |
| POST | /api/articles/:id/share | Track share |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | /api/admin/stats | Dashboard statistics |
| GET  | /api/admin/users | All users |
| PATCH | /api/admin/users/:id/toggle | Ban/Unban user |
| DELETE | /api/admin/users/:id | Delete user |
| GET  | /api/admin/comments | All comments |
| PATCH | /api/admin/comments/:id/approve | Show/Hide comment |
| POST | /api/admin/categories | Add category |
| DELETE | /api/admin/categories/:id | Delete category |

---

## ✨ Features

- 🔐 JWT-based authentication with role-based access
- 👥 Three roles: Admin, Reporter, User
- 📰 News feed with category filter, search, pagination
- 🌟 Featured articles homepage section
- ⚡ Breaking news ticker
- ❤️ Like / 💬 Comment / 🔗 Share (WhatsApp, Twitter, Facebook)
- 🔔 Real-time notifications for reporters
- 🖼️ Image upload for articles
- 📊 Admin stats dashboard
- ✅ Article approval workflow
- 🚫 User ban/unban system
- 📱 Mobile responsive design

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router v6 |
| Styling | Custom CSS (DM Sans + Playfair Display) |
| HTTP Client | Axios |
| Backend | Node.js + Express.js |
| Database | MySQL with mysql2 |
| Auth | JWT + bcryptjs |
| File Upload | Multer |
| Notifications | react-hot-toast |

---

## 📝 Notes for Submission

- Change the JWT secret in `.env` before production
- The default admin password (`admin@123`) should be changed after first login
- Article images are stored in `backend/uploads/`
- The app uses `proxy: http://localhost:5000` in frontend so API calls work without CORS issues

---

Made with ❤️ for BCA Final Year Project
