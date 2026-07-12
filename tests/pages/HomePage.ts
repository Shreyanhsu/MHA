import { Page, Locator, expect } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Public landing page (`/landing`) — Page Object.
 */
export class HomePage extends BasePage {
  readonly path = "/landing";

  readonly beginAssessmentButton: Locator;
  readonly loginButton: Locator;
  readonly heroHeading: Locator;

  constructor(page: Page) {
    super(page);
    this.heroHeading = page.getByRole("heading", {
      name: /mental clarity is the foundation/i,
    });
    this.beginAssessmentButton = page.getByRole("button", {
      name: /begin assessment/i,
    });
    this.loginButton = page.getByRole("button", { name: /^log in$/i });
  }

  async open(): Promise<void> {
    await this.goto(this.path);
    await expect(this.heroHeading).toBeVisible();
  }

  async goToSignup(): Promise<void> {
    await this.beginAssessmentButton.click();
  }

  async goToLogin(): Promise<void> {
    await this.loginButton.click();
  }
}

/**
 * Authenticated dashboard (`/`) — separate from public landing.
 */
export class DashboardPage extends BasePage {
  readonly path = "/";

  readonly welcomeHeading: Locator;
  readonly startAssessmentButton: Locator;
  readonly viewHistoryButton: Locator;

  constructor(page: Page) {
    super(page);
    this.welcomeHeading = page.getByRole("heading", {
      name: /welcome back/i,
    });
    this.startAssessmentButton = page.getByRole("button", {
      name: /start assessment|starting/i,
    });
    this.viewHistoryButton = page.getByRole("button", {
      name: /view history/i,
    });
  }

  async expectLoaded(): Promise<void> {
    await expect(this.welcomeHeading).toBeVisible();
  }

  async startAssessment(): Promise<void> {
    await this.startAssessmentButton.click();
  }

  async openHistory(): Promise<void> {
    await this.viewHistoryButton.click();
  }
}
