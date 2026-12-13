from selenium.webdriver import ActionChains
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait

from constants import TIMEOUT
from pages.base_page import BasePage


class HomePage(BasePage):
    PATH = "/index.html"
    SEARCH_INPUT = (By.ID, "search")
    LOADING = (By.CLASS_NAME, "loading-indicator")
    RESULTS_COUNT = (By.ID, "results-count")
    PRODUCT_CARDS = (By.CLASS_NAME, "product-card")
    PRODUCT_NAMES = (By.CSS_SELECTOR, ".product-card .product-name")
    PRODUCT_CATEGORIES = (By.CSS_SELECTOR, ".product-card .product-category")
    EMPTY_STATE = (By.CSS_SELECTOR, "[data-testid='empty-state']")
    CATEGORY_FILTER = (By.ID, "category-filter")
    PROMO_FRAME = (By.ID, "promo-frame")
    PROMO_CODE = (By.ID, "promo-code")
    CATEGORIES_MENU = (By.CSS_SELECTOR, "nav.main-nav .nav-categories")
    HELP_CENTER_LINK = (By.LINK_TEXT, "Help Center")

    def search(self, term):
        box = self.wait_visible(self.SEARCH_INPUT)
        box.clear()
        box.send_keys(term + Keys.ENTER)
        self.wait_for_results()

    def wait_for_results(self):
        WebDriverWait(self.driver, TIMEOUT).until(EC.invisibility_of_element_located(self.LOADING))

    def product_names(self):
        return [element.text for element in self.driver.find_elements(*self.PRODUCT_NAMES)]

    def product_categories(self):
        return [element.text for element in self.driver.find_elements(*self.PRODUCT_CATEGORIES)]

    def product_count(self):
        return len(self.driver.find_elements(*self.PRODUCT_CARDS))

    def filter_by_category(self, category):
        Select(self.find(self.CATEGORY_FILTER)).select_by_visible_text(category)
        self.wait_for_results()

    def promo_code(self):
        frame = self.find(self.PROMO_FRAME)
        self.driver.switch_to.frame(frame)
        code = WebDriverWait(self.driver, TIMEOUT).until(
            EC.visibility_of_element_located(self.PROMO_CODE)
        ).text
        self.driver.switch_to.default_content()
        return code

    def hover_categories_menu(self):
        menu = self.find(self.CATEGORIES_MENU)
        ActionChains(self.driver).move_to_element(menu).perform()
        self.wait_for_animation()

    def open_help_center(self):
        self.scroll_into_view(self.HELP_CENTER_LINK)
        self.click(self.HELP_CENTER_LINK)
