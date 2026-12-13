import os

import pytest
from selenium import webdriver
from selenium.webdriver.chrome.options import Options

from constants import CART_ITEMS
from pages.cart_page import CartPage
from pages.home_page import HomePage
from pages.product_page import ProductPage


def chrome_options():
    options = Options()
    if os.environ.get("HEADLESS", "1") != "0":
        options.add_argument("--headless=new")
    options.add_argument("--window-size=1280,900")
    options.add_experimental_option(
        "prefs",
        {
            "credentials_enable_service": False,
            "profile.password_manager_enabled": False,
            "profile.password_manager_leak_detection": False,
        },
    )
    return options


@pytest.fixture
def driver():
    browser = webdriver.Chrome(options=chrome_options())
    yield browser
    browser.quit()


@pytest.fixture
def home(driver):
    page = HomePage(driver).open()
    driver.execute_script("window.localStorage.clear();")
    driver.refresh()
    page.wait_for_page_load()
    return page


@pytest.fixture
def cart_with_items(home):
    product = ProductPage(home.driver)
    for product_id, quantity in CART_ITEMS:
        product.open_product(product_id)
        product.set_quantity(quantity)
        product.add_to_cart()
    return CartPage(home.driver).open()
