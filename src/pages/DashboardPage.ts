import { Locator, Page, expect } from '@playwright/test';

export class DashboardPage {
  readonly page: Page;
  readonly userDropdown: Locator;
  readonly logoutLink: Locator;
  readonly mainHeader: Locator;

  constructor(page: Page) {
    this.page = page;
    this.userDropdown = page.locator('.oxd-userdropdown-name');
    this.logoutLink = page.getByRole('menuitem', { name: 'Logout' });
    this.mainHeader = page.getByRole('heading', { name: 'Dashboard' });
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/.*\/dashboard\/index/);
    await expect(this.mainHeader).toBeVisible();
  }

  async getUserName(): Promise<string> {
    return (await this.userDropdown.textContent()) ?? '';
  }

  async logout() {
    await this.userDropdown.click();
    await this.logoutLink.click();
  }
}
