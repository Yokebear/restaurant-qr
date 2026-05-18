USE restaurant;

-- Default logins (bcrypt-hashed):
--   admin / admin123     (role: admin)
--   kitchen / kitchen123 (role: staff)
-- Regenerate hashes with: python -c "import bcrypt; print(bcrypt.hashpw(b'PASSWORD', bcrypt.gensalt()).decode())"
INSERT INTO users (username, password_hash, role) VALUES
    ('admin',   '$2b$12$G9OeiRD9n0lGtuusXZYdK.cboPoWNCicaFrnzePbURmvMgYdXXq06', 'admin'),
    ('kitchen', '$2b$12$6syofex7uEROp4sIWunGB.1NnOfCnrzF/wkwzYTCRenGVVYtzBKoG', 'staff');

INSERT INTO tables (table_number, seats) VALUES
    (1, 2), (2, 4), (3, 4), (4, 6), (5, 4), (6, 2);

INSERT INTO categories (name, display_order) VALUES
    ('Appetizers', 1),
    ('Main Course', 2),
    ('Desserts', 3),
    ('Drinks', 4);

INSERT INTO menu_items (name, price, category_id, is_available) VALUES
    ('Spring Rolls', 80.00, 1, TRUE),
    ('Tom Yum Soup', 120.00, 1, TRUE),
    ('Pad Thai', 150.00, 2, TRUE),
    ('Green Curry', 180.00, 2, TRUE),
    ('Fried Rice', 130.00, 2, TRUE),
    ('Mango Sticky Rice', 90.00, 3, TRUE),
    ('Coconut Ice Cream', 70.00, 3, TRUE),
    ('Thai Iced Tea', 50.00, 4, TRUE),
    ('Fresh Coconut', 60.00, 4, TRUE);
