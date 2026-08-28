# Restaurant QR Ordering System

Course project: QR-based restaurant ordering with MySQL + Flask + HTML/CSS/JS + React Native.

## Authors

- **Grits Promkunakorn**
- **Phurinut Hirunsatitporn**

Chulalongkorn University · 2-person course project.

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Python | 3.11+ | For the Flask backend |
| MySQL Server | 8.0 | Default port 3306, root password `root` |
| Node.js | 18+ | For the mobile app (Expo) |
| Android Studio | latest | Optional — only for Android emulator testing |

## Library versions (auto-installed by `pip install` / `npm install`)

**Backend (`backend/requirements.txt`):**
- Flask 3.0
- mysql-connector-python 8.3
- PyJWT 2.8
- bcrypt 4.1
- pandas 2.2
- qrcode[pil] 7.4

**Mobile (`mobile/package.json`):**
- Expo SDK 51
- React 18.2
- React Native 0.74
- React Navigation 6
- TypeScript 5.3

## Start the app

Open two PowerShell windows.

**Window 1 — backend:**
```powershell
cd C:\Users\ADMIN\Code\restaurant-qr\backend
.venv\Scripts\Activate.ps1
python app.py
```

**Window 2 — web server:**
```powershell
cd C:\Users\ADMIN\Code\restaurant-qr\web
python -m http.server 5500
```

Open in browser:
- Customer: http://localhost:5500/customer/?table=5
- Kitchen: http://localhost:5500/kitchen/
- Admin: http://localhost:5500/admin/

**Logins:** `admin` / `admin123` · `kitchen` / `kitchen123`

## Stop the app

Press **Ctrl+C** in each PowerShell window.

## Reset the database

```powershell
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -proot < backend\db\schema.sql
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -proot restaurant < backend\db\seed.sql
```

## First-time setup (only run once)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Then load the database with the reset commands above.

## Mobile (optional)

```powershell
cd mobile
npm install
npx expo start
```

## Folder layout

```
restaurant-qr/
├── backend/    Flask API + MySQL schema
├── web/        Customer / kitchen / admin pages
└── mobile/     React Native (Expo) app
```

## Tech stack
MySQL · Flask · Pandas · Plotly · HTML/CSS/JS · React Native
