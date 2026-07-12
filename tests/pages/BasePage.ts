import { Page, Locator } from "@playwright/test";

/**
 * Base Page Object — shared navigation helpers.
 */
export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  async goto(path: string): Promise<void> {
    await this.page.goto(path);
  }

  async waitForUrl(pathOrRegExp: string | RegExp): Promise<void> {
    await this.page.waitForURL(pathOrRegExp);
  }

  async getTitle(): Promise<string> {
    return this.page.title();
  }

  protected byName(name: string): Locator {
    return this.page.locator(`[name="${name}"]`);
  }

  protected byRole(
    role: Parameters<Page["getByRole"]>[0],
    options?: Parameters<Page["getByRole"]>[1]
  ): Locator {
    return this.page.getByRole(role, options);
  }

  protected byText(text: string | RegExp): Locator {
    return this.page.getByText(text);
  }
}
