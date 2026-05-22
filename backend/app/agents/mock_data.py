"""
mock_data.py — Realistic sample e-commerce data.
Used as fallback when Supabase is unreachable.
"""

MOCK_REVENUE_TIMESERIES = [
    {"month": "2024-01", "revenue": 182400.50},
    {"month": "2024-02", "revenue": 201350.75},
    {"month": "2024-03", "revenue": 198700.00},
    {"month": "2024-04", "revenue": 215600.25},
    {"month": "2024-05", "revenue": 234800.80},
    {"month": "2024-06", "revenue": 228400.60},
    {"month": "2024-07", "revenue": 241200.40},
    {"month": "2024-08", "revenue": 259700.90},
    {"month": "2024-09", "revenue": 247300.20},
    {"month": "2024-10", "revenue": 268900.55},
    {"month": "2024-11", "revenue": 312400.70},
    {"month": "2024-12", "revenue": 384600.30},
]

MOCK_CATEGORY_REVENUE = [
    {"category": "Electronics", "revenue": 892400.50},
    {"category": "Clothing", "revenue": 654200.75},
    {"category": "Home & Kitchen", "revenue": 521800.30},
    {"category": "Sports", "revenue": 387600.20},
    {"category": "Beauty", "revenue": 289400.60},
    {"category": "Books", "revenue": 143200.40},
]

MOCK_TOP_PRODUCTS = [
    {"product_name": "iPhone 15 Pro", "category": "Electronics", "revenue": 245600.00, "quantity": 312},
    {"product_name": "Samsung 65\" QLED TV", "category": "Electronics", "revenue": 198400.50, "quantity": 187},
    {"product_name": "Nike Air Max 2024", "category": "Clothing", "revenue": 156800.25, "quantity": 892},
    {"product_name": "MacBook Air M3", "category": "Electronics", "revenue": 143200.75, "quantity": 156},
    {"product_name": "Dyson V15 Vacuum", "category": "Home & Kitchen", "revenue": 118900.40, "quantity": 298},
    {"product_name": "Levi's 501 Jeans", "category": "Clothing", "revenue": 98600.60, "quantity": 1240},
    {"product_name": "Sony WH-1000XM5", "category": "Electronics", "revenue": 87400.20, "quantity": 436},
    {"product_name": "Yoga Mat Premium", "category": "Sports", "revenue": 64200.80, "quantity": 1680},
    {"product_name": "L'Oreal Serum Kit", "category": "Beauty", "revenue": 52800.30, "quantity": 1024},
    {"product_name": "Python Cookbook", "category": "Books", "revenue": 28600.10, "quantity": 2340},
]

MOCK_CITY_REVENUE = [
    {"city": "Mumbai", "revenue": 524800.60},
    {"city": "Delhi", "revenue": 468200.40},
    {"city": "Bangalore", "revenue": 412600.80},
    {"city": "Hyderabad", "revenue": 298400.20},
    {"city": "Chennai", "revenue": 256800.50},
    {"city": "Pune", "revenue": 198600.70},
    {"city": "Kolkata", "revenue": 187400.30},
    {"city": "Ahmedabad", "revenue": 154200.90},
]

MOCK_SEGMENT_DATA = [
    {"segment": "Premium", "revenue": 892400.50, "count": 4280},
    {"segment": "Regular", "revenue": 654800.75, "count": 8920},
    {"segment": "New", "revenue": 312600.30, "count": 3640},
    {"segment": "At Risk", "revenue": 128400.20, "count": 1240},
]

MOCK_PAYMENT_BREAKDOWN = [
    {"payment_method": "UPI", "count": 7840, "revenue": 892400.50},
    {"payment_method": "Credit Card", "count": 5620, "revenue": 724800.75},
    {"payment_method": "Debit Card", "count": 3280, "revenue": 412600.30},
    {"payment_method": "Net Banking", "count": 1840, "revenue": 298400.20},
    {"payment_method": "Cash on Delivery", "count": 980, "revenue": 124600.60},
]

MOCK_SUBCATEGORY_REVENUE = [
    {"sub_category": "Smartphones", "revenue": 512800.60},
    {"sub_category": "Laptops", "revenue": 387400.40},
    {"sub_category": "Men's Wear", "revenue": 312600.80},
    {"sub_category": "Televisions", "revenue": 298400.20},
    {"sub_category": "Kitchen Appliances", "revenue": 256800.50},
    {"sub_category": "Women's Wear", "revenue": 198600.70},
    {"sub_category": "Fitness Equipment", "revenue": 187400.30},
    {"sub_category": "Skincare", "revenue": 154200.90},
]

MOCK_ORDER_STATUS = [
    {"status": "completed", "count": 15840},
    {"status": "cancelled", "count": 2160},
    {"status": "pending", "count": 640},
]

MOCK_MONTHLY_NEW_USERS = [
    {"month": "2024-01", "new_users": 1240},
    {"month": "2024-02", "new_users": 1380},
    {"month": "2024-03", "new_users": 1520},
    {"month": "2024-04", "new_users": 1680},
    {"month": "2024-05", "new_users": 1840},
    {"month": "2024-06", "new_users": 1760},
    {"month": "2024-07", "new_users": 1920},
    {"month": "2024-08", "new_users": 2080},
    {"month": "2024-09", "new_users": 1980},
    {"month": "2024-10", "new_users": 2240},
    {"month": "2024-11", "new_users": 2640},
    {"month": "2024-12", "new_users": 3120},
]

def get_mock_all_data() -> dict:
    return {
        "revenue_timeseries": MOCK_REVENUE_TIMESERIES,
        "category_revenue": MOCK_CATEGORY_REVENUE,
        "top_products": MOCK_TOP_PRODUCTS,
        "city_revenue": MOCK_CITY_REVENUE,
        "segment_data": MOCK_SEGMENT_DATA,
        "payment_breakdown": MOCK_PAYMENT_BREAKDOWN,
        "subcategory_revenue": MOCK_SUBCATEGORY_REVENUE,
        "order_status": MOCK_ORDER_STATUS,
        "monthly_new_users": MOCK_MONTHLY_NEW_USERS,
    }
