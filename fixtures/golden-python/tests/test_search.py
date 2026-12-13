import pytest

from constants import PROMO_CODE
from pages.home_page import HomePage


@pytest.mark.smoke
def test_search_returns_matching_products(home):
    home.search("mug")
    names = home.product_names()
    assert len(names) >= 3
    assert all("mug" in name.lower() for name in names)
    assert home.text_of(HomePage.RESULTS_COUNT) == f"{len(names)} products"


def test_search_with_no_matches_shows_message(home):
    home.search("zzz")
    assert home.text_of(HomePage.EMPTY_STATE) == 'No products match "zzz".'
    assert len(home.driver.find_elements(*HomePage.PRODUCT_CARDS)) == 0


@pytest.mark.parametrize(
    "category, expected_count",
    [("Kitchen", 5), ("Office", 4), ("Outdoor", 3)],
    ids=["kitchen", "office", "outdoor"],
)
def test_filter_by_category(home, category, expected_count):
    home.filter_by_category(category)
    categories = home.product_categories()
    assert len(categories) == expected_count
    for shown in categories:
        assert shown == category


def test_promo_banner_shows_coupon_code(home):
    assert home.promo_code() == PROMO_CODE
