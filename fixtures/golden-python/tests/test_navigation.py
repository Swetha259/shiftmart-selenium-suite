import pytest
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from constants import HOME_TITLE, TIMEOUT
from pages.home_page import HomePage


def test_categories_menu_opens_on_hover(home):
    home.hover_categories_menu()
    home.click((By.LINK_TEXT, "Outdoor"))
    home.wait_for_url("category=Outdoor")
    home.wait_for_page_load()
    assert home.product_count() == 3
    assert home.product_categories() == ["Outdoor", "Outdoor", "Outdoor"]


@pytest.mark.smoke
def test_main_navigation_links(home):
    links = home.driver.find_elements(By.CSS_SELECTOR, "nav.main-nav a")
    assert len(links) >= 4
    home.click(HomePage.CART_LINK)
    WebDriverWait(home.driver, TIMEOUT).until(EC.title_is("Your cart | ShiftMart"))
    assert home.text_of((By.ID, "empty-cart")) == "Your cart is empty."
    home.driver.back()
    WebDriverWait(home.driver, TIMEOUT).until(EC.title_is(HOME_TITLE))
    assert home.title == HOME_TITLE
