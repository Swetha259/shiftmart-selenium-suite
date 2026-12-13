from selenium.webdriver import ActionChains
from selenium.webdriver.common.by import By

from pages.base_page import BasePage


class ProductPage(BasePage):
    PATH = "/product.html"
    QUANTITY = (By.ID, "qty")
    ADD_TO_CART = (By.ID, "add-to-cart")
    TOAST = (By.CSS_SELECTOR, ".toast[role='status']")
    IMAGE = (By.ID, "product-image")
    CARE_GUIDE_LINK = (By.PARTIAL_LINK_TEXT, "care guide")
    BREADCRUMBS = (By.CSS_SELECTOR, "nav.breadcrumb li")

    def open_product(self, product_id):
        self.driver.get(f"{self.base_url}{self.PATH}?id={product_id}")
        self.wait_for_page_load()
        return self

    def set_quantity(self, quantity):
        self.enter_text(self.QUANTITY, str(quantity))

    def add_to_cart(self):
        self.click(self.ADD_TO_CART)
        self.wait_visible(self.TOAST)

    def zoom_image(self):
        image = self.wait_visible(self.IMAGE)
        ActionChains(self.driver).double_click(image).perform()
        return image

    def breadcrumb_items(self):
        return [item.text for item in self.driver.find_elements(*self.BREADCRUMBS)]
