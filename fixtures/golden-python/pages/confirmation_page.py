from selenium.webdriver.common.by import By

from pages.base_page import BasePage


class ConfirmationPage(BasePage):
    PATH = "/confirmation.html"
    ORDER_NUMBER = (By.ID, "order-number")
    ORDER_TOTAL = (By.ID, "order-total")

    def order_number(self):
        return self.text_of(self.ORDER_NUMBER)

    def order_total(self):
        return self.text_of(self.ORDER_TOTAL)
