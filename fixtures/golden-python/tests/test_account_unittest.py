import unittest

from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from constants import BASE_URL, HOME_TITLE, TIMEOUT, VALID_USER
from pages.account_page import AccountPage
from pages.login_page import LoginPage


class AccountTests(unittest.TestCase):
    def setUp(self):
        options = Options()
        options.add_argument("--headless=new")
        options.add_argument("--window-size=1280,900")
        self.driver = webdriver.Chrome(options=options)
        LoginPage(self.driver, BASE_URL).open().login(*VALID_USER)
        WebDriverWait(self.driver, TIMEOUT).until(
            EC.visibility_of_element_located((By.ID, "user-greeting"))
        )
        self.account = AccountPage(self.driver, BASE_URL).open()

    def tearDown(self):
        self.driver.quit()

    def test_order_history_lists_orders(self):
        self.assertEqual(self.account.text_of(AccountPage.WELCOME), "Welcome back, swetha")
        rows = self.account.order_rows()
        self.assertEqual(len(rows), 3)
        self.assertIn("SM-100231", rows[0].text)

    def test_sign_out_returns_to_home(self):
        self.account.sign_out()
        WebDriverWait(self.driver, TIMEOUT).until(EC.title_is(HOME_TITLE))
        sign_in = self.driver.find_element(By.LINK_TEXT, "Sign in")
        self.assertTrue(sign_in.is_displayed())
        self.assertNotIn("Hi, swetha", self.driver.find_element(By.CSS_SELECTOR, "nav.main-nav").text)


if __name__ == "__main__":
    unittest.main()
