"""Shared data for the ShiftMart golden suite. Every value here is synthetic."""
import os

BASE_URL = os.environ.get("SHIFTMART_URL", "http://127.0.0.1:4173").rstrip("/")
TIMEOUT = 10

HOME_TITLE = "Shop | ShiftMart"
VALID_USER = ("swetha", "shiftmart123")
PROMO_CODE = "SAVE10"

# Desk lamp x1 ($39.99), then Ceramic coffee mug x2 ($25.98).
CART_ITEMS = [("p6", 1), ("p1", 2)]
CART_SUBTOTAL = "$65.97"
CART_DISCOUNT = "-$6.60"
CART_TOTAL_WITH_COUPON = "$59.37"

SHIPPING = {
    "full_name": "Alex Tester",
    "email": "alex.tester@example.com",
    "address": "1 Test Street",
    "city": "Springfield",
    "postcode": "00000",
}

VALID_CARD = ("4242 4242 4242 4242", "12/30", "123")
EXPIRED_CARD = ("4242 4242 4242 4242", "01/20", "123")
