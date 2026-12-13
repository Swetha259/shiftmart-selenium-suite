import time

from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from constants import TIMEOUT
from pages.product_page import ProductPage


def test_add_to_cart_updates_badge(driver):
    product = ProductPage(driver).open_product("p1")
    product.set_quantity(3)
    product.add_to_cart()
    time.sleep(1)
    assert product.cart_badge_text() == "Cart (3)"


def test_double_click_zooms_product_image(driver):
    product = ProductPage(driver).open_product("p3")
    image = product.zoom_image()
    classes = image.get_attribute("class") or ""
    assert "zoomed" in classes.split()


def test_care_guide_opens_in_new_window(driver):
    product = ProductPage(driver).open_product("p5")
    assert product.breadcrumb_items() == ["Shop", "Kitchen", "Bamboo cutting board"]
    original = driver.current_window_handle
    product.click(ProductPage.CARE_GUIDE_LINK)
    WebDriverWait(driver, TIMEOUT).until(EC.number_of_windows_to_be(2))
    new_window = [handle for handle in driver.window_handles if handle != original][0]
    driver.switch_to.window(new_window)
    WebDriverWait(driver, TIMEOUT).until(EC.title_is("Size & care guide | ShiftMart"))
    assert driver.find_element(By.TAG_NAME, "h1").text == "Size & care guide"
    driver.close()
    driver.switch_to.window(original)
    assert driver.title == "Bamboo cutting board | ShiftMart"
