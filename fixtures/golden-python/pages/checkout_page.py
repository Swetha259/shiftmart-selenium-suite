from selenium.webdriver.common.by import By

from pages.base_page import BasePage


class CheckoutPage(BasePage):
    PATH = "/checkout.html"
    ORDER_TOTAL = (By.ID, "checkout-total")
    FULL_NAME = (By.ID, "full-name")
    EMAIL = (By.NAME, "email")
    ADDRESS = (By.ID, "address")
    CITY = (By.ID, "city")
    POSTCODE = (By.ID, "postcode")
    PAYMENT_FRAME = "payment-frame"
    CARD_NUMBER = (By.ID, "card-number")
    CARD_EXPIRY = (By.ID, "card-expiry")
    CARD_CVC = (By.ID, "card-cvc")
    PAY = (By.ID, "pay-button")
    PAYMENT_STATUS = (By.ID, "payment-status")
    PLACE_ORDER = (By.ID, "place-order")

    def fill_shipping(self, details):
        self.enter_text(self.FULL_NAME, details["full_name"])
        self.enter_text(self.EMAIL, details["email"])
        self.enter_text(self.ADDRESS, details["address"])
        self.enter_text(self.CITY, details["city"])
        self.enter_text(self.POSTCODE, details["postcode"])

    def submit_payment(self, number, expiry, cvc):
        self.driver.switch_to.frame(self.PAYMENT_FRAME)
        self.enter_text(self.CARD_NUMBER, number)
        self.enter_text(self.CARD_EXPIRY, expiry)
        self.enter_text(self.CARD_CVC, cvc)
        self.click(self.PAY)
        status = self.text_of(self.PAYMENT_STATUS)
        self.driver.switch_to.default_content()
        return status

    def place_order_enabled(self):
        return self.find(self.PLACE_ORDER).is_enabled()

    def place_order(self):
        self.click(self.PLACE_ORDER)
        self.wait_for_url("confirmation.html")
