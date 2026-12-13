from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from constants import HOME_TITLE, TIMEOUT
from pages.help_page import HelpPage


def test_help_center_answers_shipping_question(home):
    driver = home.driver
    original = driver.current_window_handle
    home.open_help_center()
    WebDriverWait(driver, TIMEOUT).until(EC.number_of_windows_to_be(2))
    new_window = [handle for handle in driver.window_handles if handle != original][0]
    driver.switch_to.window(new_window)
    WebDriverWait(driver, TIMEOUT).until(EC.title_contains("Help Center"))
    help_center = HelpPage(driver)
    assert len(help_center.questions()) == 4
    help_center.expand(HelpPage.SHIPPING_QUESTION)
    assert "3-5 business days" in help_center.answer_text(HelpPage.SHIPPING_ANSWER)
    driver.close()
    driver.switch_to.window(original)
    assert home.title == HOME_TITLE
