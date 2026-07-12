import { Page, Locator, expect } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Login page (`/login`) — Page Object.
 */
export class LoginPage extends BasePage {
  readonly path = "/login";

  readonly heading: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly createAccountLink: Locator;
  readonly forgotPasswordLink: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole("heading", { name: /welcome back/i });
    this.emailInput = page.locator('input[type="email"]');
    this.passwordInput = page.locator('input[type="password"]');
    this.submitButton = page.getByRole("button", { name: /^log in$/i });
    this.createAccountLink = page.getByRole("link", {
      name: /create account/i,
    });
    this.forgotPasswordLink = page.getByRole("link", {
      name: /forgot password/i,
    });
    this.errorMessage = page.locator("p.text-red-600");
  }

  async open(): Promise<void> {
    await this.goto(this.path);
    await expect(this.heading).toBeVisible();
  }

  async fillCredentials(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
  }

  async submit(): Promise<void> {
    await this.submitButton.click();
  }

  async login(email: string, password: string): Promise<void> {
    await this.fillCredentials(email, password);
    await this.submit();
  }

  async getDisplayedError(): Promise<string> {
    return (await this.errorMessage.textContent())?.trim() ?? "";
  }
}
