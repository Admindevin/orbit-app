import { test, expect } from '@playwright/test'

test.describe('Logout Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Login first
    await page.goto('/auth/login')
    await page.fill('input[type="email"]', 'testuser@example.com')
    await page.fill('input[type="password"]', 'Password123!')
    await page.click('button[type="submit"]')
    await page.waitForURL('/feed')
  })

  test('should logout successfully', async ({ page }) => {
    // Open user menu
    await page.click('[data-testid="user-menu"]')
    
    // Click logout
    await page.click('text=Logout')
    
    // Wait for navigation to login page
    await page.waitForURL('/auth/login')
    await expect(page).toHaveURL('/auth/login')
    await expect(page.locator('text=Welcome back')).toBeVisible()
  })

  test('should clear user data after logout', async ({ page }) => {
    // Logout
    await page.click('[data-testid="user-menu"]')
    await page.click('text=Logout')
    await page.waitForURL('/auth/login')
    
    // Verify localStorage is cleared
    const token = await page.evaluate(() => localStorage.getItem('authToken'))
    expect(token).toBeNull()
    
    // Verify cannot access protected routes
    await page.goto('/feed')
    await expect(page).toHaveURL('/auth/login')
  })

  test('should redirect to login when accessing protected routes after logout', async ({ page }) => {
    // Logout
    await page.click('[data-testid="user-menu"]')
    await page.click('text=Logout')
    await page.waitForURL('/auth/login')
    
    // Try to access protected routes
    await page.goto('/messages')
    await expect(page).toHaveURL('/auth/login')
    
    await page.goto('/profile')
    await expect(page).toHaveURL('/auth/login')
    
    await page.goto('/notifications')
    await expect(page).toHaveURL('/auth/login')
  })
})