from faker import Faker
import random
import psycopg2
from psycopg2.extras import execute_values

fake = Faker()

# 🔑 PUT YOUR SUPABASE DETAILS HERE
conn = psycopg2.connect(
    "postgresql://postgres.idbjfeulxlpryttpbytj:Navyajain30%40%23@aws-1-ap-south-1.pooler.supabase.com:6543/postgres"
)
cur = conn.cursor()

print("✅ Connected to DB... Preparing High-Speed Bulk Generation")

# ---------------- USERS ----------------
segments = ["New", "Returning", "Premium"]
users_data = []

for _ in range(2000):
    users_data.append((
        fake.name(),
        fake.email(),
        fake.city(),
        "India",
        fake.date_between(start_date='-10y', end_date='today'),
        random.choice(segments)
    ))

execute_values(
    cur,
    """INSERT INTO users (name, email, city, country, signup_date, segment) VALUES %s""",
    users_data
)
conn.commit()
print("✅ 2,000 Users securely bulk-inserted!")

# ---------------- PRODUCTS ----------------
categories = {
    "Electronics": ["Phones", "Laptops", "Accessories"],
    "Clothing": ["Men", "Women", "Kids"],
    "Home": ["Furniture", "Decor", "Kitchen"],
    "Sports": ["Fitness", "Outdoor", "Indoor"]
}

products_data = []
for cat, subs in categories.items():
    for sub in subs:
        for i in range(10):
            products_data.append((
                f"{sub}_Product_{i}",
                cat,
                sub,
                round(random.uniform(100, 5000), 2)
            ))

execute_values(
    cur,
    """INSERT INTO products (product_name, category, sub_category, price) VALUES %s""",
    products_data
)
conn.commit()
print("✅ Products bulk-inserted!")


# FETCH VALID IDS TO PREVENT FOREIGN KEY ERRORS
cur.execute("SELECT user_id FROM users")
valid_user_ids = [row[0] for row in cur.fetchall()]

cur.execute("SELECT product_id FROM products")
valid_product_ids = [row[0] for row in cur.fetchall()]


# ---------------- ORDERS + ITEMS ----------------
order_count = 50000
orders_data = []

print("⏳ Generating 50,000 Orders in memory...")
for i in range(order_count):
    order_date = fake.date_between(start_date='-10y', end_date='today')
    orders_data.append((
        random.choice(valid_user_ids), 
        order_date, 
        random.choice(["completed", "completed", "cancelled"])
    ))

print("🚀 Bulk inserting 50,000 Orders to Supabase (This takes a few seconds)...")
# Using fetch=True returns the generated ID from postgres sequence
# Assuming the primary key for orders is 'id' or 'order_id'. We don't know the exact column name for orders primary key.
# We will use 'id' as standard, or 'order_id' if that was specified. The previous script used 'order_id'.
inserted_orders = execute_values(
    cur,
    """INSERT INTO orders (user_id, order_date, status) VALUES %s RETURNING order_id, order_date""",
    orders_data,
    fetch=True
)
conn.commit()

# Now generate Order Items & Payments based on actually inserted IDs
order_items_data = []
payments_data = []

print("⏳ Generating Order Items & Payments...")
for row in inserted_orders:
    order_id = row[0]
    order_date = row[1]
    
    multiplier = 1.5 if order_date.month in [10, 11, 12] else 1

    for _ in range(random.randint(1, 3)):
        quantity = random.randint(1, 4)
        base_price = random.uniform(200, 2000)
        revenue = quantity * base_price * multiplier

        order_items_data.append((
            order_id,
            random.choice(valid_product_ids),  # Valid Product ID
            quantity,
            round(revenue, 2)
        ))

    payments_data.append((
        order_id,
        random.choice(["UPI", "Card", "Wallet"]),
        random.choice(["Completed", "Completed", "Failed"]),
        order_date
    ))

print("🚀 Bulk inserting Order Items...")
execute_values(
    cur,
    """INSERT INTO order_items (order_id, product_id, quantity, revenue) VALUES %s""",
    order_items_data
)
conn.commit()

print("🚀 Bulk inserting Payments...")
execute_values(
    cur,
    """INSERT INTO payments (order_id, payment_method, payment_status, payment_date) VALUES %s""",
    payments_data
)
conn.commit()

cur.close()
conn.close()

print("🔥 Database fully populated flawlessly in record time!")