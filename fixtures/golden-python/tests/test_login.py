import pytest
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from constants import TIMEOUT, VALID_USER
from pages.login_page import LoginPage


@pytest.mark.smoke
def test_login_redirects_to_account(driver):
    login = LoginPage(driver).open()
    login.login(*VALID_USER)
    WebDriverWait(driver, TIMEOUT).until(EC.url_contains("/account.html"))
    assert login.greeting_text() == "Hi, swetha"


@pytest.mark.parametrize(
    "username, password, message",
    [
        ("swetha", "wrong-password", "Invalid username or password."),
        ("nobody", "shiftmart123", "Invalid username or password."),
        ("", "", "Enter your username and password."),
    ],
    ids=["wrong-password", "unknown-user", "empty-fields"],
)
def test_login_rejects_invalid_credentials(driver, username, password, message):
    login = LoginPage(driver).open()
    login.login(username, password)
    assert login.error_text() == message
    assert "login.html" in driver.current_url
