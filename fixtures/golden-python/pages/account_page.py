from selenium.webdriver.common.by import By

from pages.base_page import BasePage


class AccountPage(BasePage):
    PATH = "/account.html"
    WELCOME = (By.ID, "welcome")
    ORDER_ROWS = (By.CSS_SELECTOR, "table#orders tbody tr")
    SIGN_OUT = (By.XPATH, "//button[text()='Sign out']")

    def order_rows(self):
        return self.driver.find_elements(*self.ORDER_ROWS)

    def sign_out(self):
        self.click(self.SIGN_OUT)
