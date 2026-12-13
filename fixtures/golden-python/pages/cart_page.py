from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from constants import TIMEOUT
from pages.base_page import BasePage


class CartPage(BasePage):
    PATH = "/cart.html"
    LINES = (By.CSS_SELECTOR, "tr.cart-line")
    LINE_NAME = (By.CLASS_NAME, "line-name")
    SUBTOTAL = (By.ID, "subtotal")
    DISCOUNT = (By.ID, "discount")
    TOTAL = (By.ID, "total")
    COUPON = (By.NAME, "coupon")
    APPLY_COUPON = (By.XPATH, "//form[@id='coupon-form']//button[normalize-space()='Apply']")
    CHECKOUT = (By.ID, "checkout-button")

    def lines(self):
        return self.driver.find_elements(*self.LINES)

    def line_names(self):
        return [line.find_element(*self.LINE_NAME).text for line in self.lines()]

    def line_locator(self, product_name):
        return (
            By.XPATH,
            f"//tr[contains(@class, 'cart-line')][td[@class='line-name' and normalize-space()='{product_name}']]",
        )

    def remove_line(self, product_name):
        row = self.find(self.line_locator(product_name))
        row.find_element(By.CSS_SELECTOR, "button.remove-line").click()
        WebDriverWait(self.driver, TIMEOUT).until(EC.alert_is_present())
        alert = self.driver.switch_to.alert
        message = alert.text
        alert.accept()
        return message

    def wait_for_line_removed(self, product_name):
        WebDriverWait(self.driver, TIMEOUT).until(
            EC.invisibility_of_element_located(self.line_locator(product_name))
        )

    def apply_coupon(self, code):
        self.find(self.COUPON).send_keys(code)
        self.click(self.APPLY_COUPON)
        WebDriverWait(self.driver, TIMEOUT).until(EC.visibility_of_element_located(self.DISCOUNT))

    def amount(self, locator):
        return float(self.text_of(locator).replace("-", "").replace("$", ""))

    def stored_item_count(self):
        return self.driver.execute_script(
            "return JSON.parse(window.localStorage.getItem('shiftmart.cart') || '[]').length;"
        )
