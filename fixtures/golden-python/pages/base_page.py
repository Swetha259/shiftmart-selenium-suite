import time

from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from constants import BASE_URL, TIMEOUT


class BasePage:
    PATH = "/index.html"
    HEADING = (By.TAG_NAME, "h1")
    CART_LINK = (By.PARTIAL_LINK_TEXT, "Cart")
    USER_GREETING = (By.ID, "user-greeting")

    def __init__(self, driver, base_url=BASE_URL):
        self.driver = driver
        self.base_url = base_url

    def open(self):
        self.driver.get(self.base_url + self.PATH)
        self.wait_for_page_load()
        return self

    def wait_for_page_load(self):
        WebDriverWait(self.driver, TIMEOUT).until(
            lambda d: d.execute_script("return document.readyState") == "complete"
        )

    def find(self, locator):
        return WebDriverWait(self.driver, TIMEOUT).until(EC.presence_of_element_located(locator))

    def wait_visible(self, locator):
        return WebDriverWait(self.driver, TIMEOUT).until(EC.visibility_of_element_located(locator))

    def click(self, locator):
        WebDriverWait(self.driver, TIMEOUT).until(EC.element_to_be_clickable(locator)).click()

    def enter_text(self, locator, text):
        field = self.wait_visible(locator)
        field.clear()
        field.send_keys(text)

    def text_of(self, locator):
        return self.wait_visible(locator).text

    def wait_for_url(self, fragment):
        WebDriverWait(self.driver, TIMEOUT).until(EC.url_contains(fragment))

    def scroll_into_view(self, locator):
        element = self.find(locator)
        self.driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", element)

    def wait_for_animation(self):
        time.sleep(0.5)

    def heading_text(self):
        return self.text_of(self.HEADING)

    def cart_badge_text(self):
        return self.text_of(self.CART_LINK)

    def greeting_text(self):
        return self.text_of(self.USER_GREETING)

    @property
    def title(self):
        return self.driver.title
