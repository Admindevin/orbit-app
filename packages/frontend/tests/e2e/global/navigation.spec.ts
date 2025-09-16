import { test, expect } from '@playwright/test'

test.describe('Global Navigation', () => {
  test.beforeEach(async ({ page }) => {
    // Login first
    await page.goto('/auth/login')
    await page.fill('input[type="email"]', 'testuser@example.com')
    await page.fill('input[type="password"]', 'Password123!')
    await page.click('button[type="submit"]')
    await page.waitForURL('/feed')
  })

  test('should navigate between main pages', async ({ page }) => {
    // Navigate to Explore
    await page.click('text=Explore')
    await expect(page).toHaveURL('/explore')
    await expect(page.locator('text=Trending Topics')).toBeVisible()
    
    // Navigate to Notifications
    await page.click('text=Notifications')
    await expect(page).toHaveURL('/notifications')
    await expect(page.locator('text=All Notifications')).toBeVisible()
    
    // Navigate to Messages
    await page.click('text=Messages')
    await expect(page).toHaveURL('/messages')
    await expect(page.locator('text=Conversations')).toBeVisible()
    
    // Navigate back to Feed
    await page.click('text=Feed')
    await expect(page).toHaveURL('/feed')
    await expect(page.locator('text=Welcome to your feed')).toBeVisible()
  })

  test('should show active state for current page', async ({ page }) => {
    // Check feed is active
    await expect(page.locator('text=Feed').locator('..')).toHaveClass(/active/)
    
    // Go to explore and check active state
    await page.click('text=Explore')
    await expect(page.locator('text=Explore').locator('..')).toHaveClass(/active/)
    await expect(page.locator('text=Feed').locator('..')).not.toHaveClass(/active/)
  })

  test('should maintain navigation state on refresh', async ({ page }) => {
    // Navigate to explore
    await page.click('text=Explore')
    await expect(page).toHaveURL('/explore')
    
    // Refresh page
    await page.reload()
    
    // Verify still on explore with active state
    await expect(page).toHaveURL('/explore')
    await expect(page.locator('text=Explore').locator('..')).toHaveClass(/active/)
  })

  test('should show mobile navigation menu', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Open mobile menu
    await page.click('[data-testid="mobile-menu-button"]')
    
    // Verify menu is visible
    await expect(page.locator('[data-testid="mobile-menu"]')).toBeVisible()
    
    // Navigate using mobile menu
    await page.click('text=Notifications')
    await expect(page).toHaveURL('/notifications')
  })

  test('should handle keyboard navigation', async ({ page }) => {
    // Focus navigation
    await page.keyboard.press('Tab')
    
    // Navigate using keyboard
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL('/explore')
  })
})