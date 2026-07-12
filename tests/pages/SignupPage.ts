import { Page, Locator, expect } from "@playwright/test";
import { BasePage } from "./BasePage";
import type { StudentCredentials } from "../config/types";

/**
 * Signup page (`/signup`) — Page Object.
 * Selectors centralized here; do not duplicate in specs.
 */
export class SignupPage extends BasePage {
  readonly path = "/signup";

  readonly heading: Locator;
  readonly fullNameInput: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly dobInput: Locator;
  readonly collegeInput: Locator;
  readonly courseInput: Locator;
  readonly yearSelect: Locator;
  readonly submitButton: Locator;
  readonly loginLink: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole("heading", {
      name: /begin your assessment journey/i,
    });
    this.fullNameInput = this.byName("fullName");
    this.emailInput = this.byName("email");
    this.passwordInput = this.byName("password");
    this.dobInput = this.byName("dob");
    this.collegeInput = this.byName("college");
    this.courseInput = this.byName("course");
    this.yearSelect = this.byName("year");
    this.submitButton = page.getByRole("button", {
      name: /create student account|creating account/i,
    });
    this.loginLink = page.getByRole("link", { name: /log in/i });
    this.errorMessage = page.locator("p.text-red-600");
  }

  async open(): Promise<void> {
    await this.goto(this.path);
    // Prefer form readiness over a single marketing heading (SPA may hydrate slowly)
    await expect(this.emailInput).toBeVisible({ timeout: 30_000 });
    await expect(this.submitButton).toBeVisible();
  }

  async fillStudentDetails(student: StudentCredentials): Promise<void> {
    await this.fullNameInput.fill(student.fullName);
    await this.emailInput.fill(student.email);
    await this.passwordInput.fill(student.password);
    await this.dobInput.fill(student.dateOfBirth);
    await this.collegeInput.fill(student.college);
    await this.courseInput.fill(student.course);
    await this.yearSelect.selectOption(student.year);
  }

  async submit(): Promise<void> {
    await this.submitButton.click();
  }

  async signup(student: StudentCredentials): Promise<void> {
    await this.fillStudentDetails(student);
    await this.submit();
  }

  async getDisplayedError(): Promise<string> {
    return (await this.errorMessage.textContent())?.trim() ?? "";
  }
}
