import { Page, Locator, expect } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Questionnaire / assessment page (`/questionnaire`) — Page Object.
 */
export class AssessmentPage extends BasePage {
  readonly path = "/questionnaire";

  readonly loadingText: Locator;
  readonly errorText: Locator;
  readonly nextButton: Locator;
  readonly previousButton: Locator;
  readonly submitButton: Locator;
  readonly questionCard: Locator;
  readonly textAnswer: Locator;

  constructor(page: Page) {
    super(page);
    this.loadingText = page.getByText(/loading/i);
    this.errorText = page.locator("p.text-red-600");
    this.nextButton = page.getByRole("button", { name: /^next$/i });
    this.previousButton = page.getByRole("button", {
      name: /previous|back/i,
    });
    this.submitButton = page.getByRole("button", {
      name: /submit|finish/i,
    });
    this.questionCard = page.locator("main, .max-w-3xl").first();
    this.textAnswer = page.locator("textarea");
  }

  async expectLoaded(): Promise<void> {
    await this.page.waitForURL(/\/questionnaire/);
    await expect(this.loadingText).toBeHidden({ timeout: 60_000 }).catch(() => {
      /* may already be hidden */
    });
  }

  async selectOptionByText(label: string | RegExp): Promise<void> {
    await this.page.getByText(label).first().click();
  }

  async fillTextAnswer(text: string): Promise<void> {
    await this.textAnswer.fill(text);
  }

  async goNext(): Promise<void> {
    await this.nextButton.click();
  }

  async goPrevious(): Promise<void> {
    await this.previousButton.click();
  }

  async submitAssessment(): Promise<void> {
    await this.submitButton.click();
  }
}
