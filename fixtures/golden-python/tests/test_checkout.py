import re

from constants import CART_SUBTOTAL, EXPIRED_CARD, SHIPPING, VALID_CARD
from pages.cart_page import CartPage
from pages.checkout_page import CheckoutPage
from pages.confirmation_page import ConfirmationPage


def test_checkout_places_order(cart_with_items):
    cart_with_items.click(CartPage.CHECKOUT)
    checkout = CheckoutPage(cart_with_items.driver)
    checkout.wait_for_url("checkout.html")
    assert checkout.text_of(CheckoutPage.ORDER_TOTAL) == CART_SUBTOTAL
    checkout.fill_shipping(SHIPPING)
    assert checkout.submit_payment(*VALID_CARD) == "Payment approved"
    checkout.place_order()
    confirmation = ConfirmationPage(checkout.driver)
    assert confirmation.heading_text() == "Thank you for your order"
    assert re.fullmatch(r"SM-\d{6}", confirmation.order_number())
    assert confirmation.order_total() == CART_SUBTOTAL


def test_checkout_rejects_expired_card(cart_with_items):
    checkout = CheckoutPage(cart_with_items.driver).open()
    checkout.fill_shipping(SHIPPING)
    assert checkout.submit_payment(*EXPIRED_CARD) == "Card expired"
    assert not checkout.place_order_enabled()
