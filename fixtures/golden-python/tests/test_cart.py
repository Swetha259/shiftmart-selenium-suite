from constants import CART_DISCOUNT, CART_SUBTOTAL, CART_TOTAL_WITH_COUPON, PROMO_CODE
from pages.cart_page import CartPage


def test_cart_subtotal_reflects_quantities(cart_with_items):
    cart = cart_with_items
    assert len(cart.lines()) == 2
    assert cart.line_names() == ["Desk lamp", "Ceramic coffee mug"]
    assert cart.text_of(CartPage.SUBTOTAL) == CART_SUBTOTAL


def test_coupon_reduces_total(cart_with_items):
    cart = cart_with_items
    cart.apply_coupon(PROMO_CODE)
    assert cart.text_of(CartPage.DISCOUNT) == CART_DISCOUNT
    assert cart.amount(CartPage.TOTAL) < cart.amount(CartPage.SUBTOTAL)
    assert cart.text_of(CartPage.TOTAL) == CART_TOTAL_WITH_COUPON


def test_remove_item_after_confirming(cart_with_items):
    cart = cart_with_items
    message = cart.remove_line("Desk lamp")
    assert message == "Remove Desk lamp from your cart?"
    cart.wait_for_line_removed("Desk lamp")
    assert len(cart.lines()) == 1
    assert cart.stored_item_count() == 1


def test_cart_survives_page_reload(cart_with_items):
    cart = cart_with_items
    cart.driver.refresh()
    cart.wait_for_page_load()
    assert cart.stored_item_count() == 2
    assert cart.text_of(CartPage.SUBTOTAL) != "$0.00"
    assert cart.cart_badge_text() == "Cart (3)"
