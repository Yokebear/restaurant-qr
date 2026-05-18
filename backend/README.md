# Backend (Flask)

REST API serving the customer, kitchen, and admin clients. MySQL is the source of truth.

## Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Health check |
| GET | `/menu` | All menu items (joined with categories) |
| GET | `/menu/<category>` | Menu by category name |
| POST | `/order` | Place order — body: `{table_id, items: [{menu_item_id, quantity, notes}]}` |
| GET | `/order/<table_id>` | Active order for a table |
| PUT | `/order/<order_id>/status` | Kitchen updates status — body: `{status}` |
| GET | `/admin/orders` | All orders |
| POST | `/admin/menu` | Add menu item |
| PUT | `/admin/menu/<id>` | Edit menu item |
| DELETE | `/admin/menu/<id>` | Delete menu item |
| GET | `/admin/analytics` | Sales aggregates (Pandas) |
| POST | `/auth/login` | Staff/admin login |

## Run

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python app.py
```

## Folder layout
```
backend/
├── app.py              Flask app factory
├── config.py           Env config
├── routes/             One blueprint per resource
├── services/           MySQL connection pool, JWT auth helpers
└── db/                 schema.sql, seed.sql
```
