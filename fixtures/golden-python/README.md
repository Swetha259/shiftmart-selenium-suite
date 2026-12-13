# Golden Python suite

A synthetic Selenium suite for [ShiftMart](../shiftmart/), written in the style of a real pytest project: page objects with locator tuples, a BasePage of wrapper helpers, shared constants, conftest fixtures, parametrised tests and one legacy `unittest.TestCase` file. It is TestShift's reference input. Every conversion rule, counterexample and scoreboard row is measured against it.

It must stay green under Selenium on the clean app, and every planted bug must be caught by at least one of its tests. Both are checked by `scripts/run-golden.mjs`.

## Run it

```bash
python -m venv .venv
.venv/Scripts/python -m pip install -r fixtures/golden-python/requirements.txt   # .venv/bin/python on macOS and Linux

node fixtures/shiftmart/server.mjs                      # in one terminal
cd fixtures/golden-python && ../../.venv/Scripts/python -m pytest -q   # in another

node scripts/run-golden.mjs                             # or: start ShiftMart, run, stop
node scripts/run-golden.mjs --all --concurrency 2       # clean app plus each planted bug
```

`SHIFTMART_URL` points the suite at another address (default `http://127.0.0.1:4173`). `HEADLESS=0` shows the browser.

## Layout

| Path | Role |
|---|---|
| `constants.py` | Base URL, timeout, synthetic user, cart, cards and shipping details |
| `pages/base_page.py` | Wrapper helpers: `find`, `wait_visible`, `click`, `enter_text`, `text_of`, `wait_for_url`, `scroll_into_view`, `wait_for_animation` |
| `pages/*_page.py` | One page object per ShiftMart page, with locator tuples as class attributes |
| `conftest.py` | `driver`, `home` and `cart_with_items` fixtures |
| `tests/test_*.py` | pytest tests |
| `tests/test_account_unittest.py` | `unittest.TestCase` with `setUp` and `tearDown` |

## What it exercises

24 collected tests from 20 test functions (two functions are parametrised into 3 cases each, with ids). Counted from the syntax tree by `python scripts/count-golden-constructs.py` on 13 Dec:

| Construct | Count |
|---|---|
| `WebDriverWait` | 19 |
| `find_elements` | 9 |
| `find_element` | 5 |
| `switch_to.frame` (promo banner, payment form) | 2 |
| `switch_to.window` (two new windows, in and back) | 4 |
| `switch_to.alert` | 1 |
| `execute_script` | 4 |
| `ActionChains` (hover, double-click) | 2 |
| `Select` | 1 |
| `time.sleep` | 2 |
| `Keys.ENTER` | 1 |
| `assert` statements | 43 |
| `unittest` `self.assert*` calls | 5 |
| `By` kinds used | all 8: `ID` 31, `CSS_SELECTOR` 12, `CLASS_NAME` 4, `NAME` 4, `XPATH` 4, `LINK_TEXT` 3, `PARTIAL_LINK_TEXT` 2, `TAG_NAME` 2 |
| Expected conditions | `visibility_of_element_located` 4, `title_is` 4, `url_contains` 2, `invisibility_of_element_located` 2, `number_of_windows_to_be` 2, `title_contains` 1, `alert_is_present` 1, `presence_of_element_located` 1, `element_to_be_clickable` 1 |
| pytest | 3 fixtures, 2 `parametrize`, 3 `smoke` marks |
| Page-object classes | 9 (BasePage and 8 pages) |

Rerun the script after any change to the suite and update this table.
