from selenium.webdriver.common.by import By

from pages.base_page import BasePage


class HelpPage(BasePage):
    PATH = "/help.html"
    QUESTIONS = (By.CLASS_NAME, "faq-question")
    SHIPPING_QUESTION = (
        By.XPATH,
        "//button[contains(@class, 'faq-question')][normalize-space()='How long does shipping take?']",
    )
    SHIPPING_ANSWER = (By.ID, "faq-answer-shipping")

    def questions(self):
        return self.driver.find_elements(*self.QUESTIONS)

    def expand(self, question):
        self.click(question)

    def answer_text(self, answer):
        return self.text_of(answer)
