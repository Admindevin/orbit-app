import { test, expect } from '@playwright/test'

test.describe('Notifications', () => {
  test.beforeEach(async ({ page }) => {
    // Login first
    await page.goto('/auth/login')
    await page.fill('input[type="email"]', 'testuser@example.com')
    await page.fill('input[type="password"]', 'Password123!')
    await page.click('button[type="submit"]')
    await page.waitForURL('/feed')
  })

  test('should show notifications bell with count', async ({ page }) => {
    // Verify notification bell exists with count
    const bell = page.locator('[data-testid="notification-bell"]')
    await expect(bell).toBeVisible()
    
    const count = page.locator('[data-testid="notification-count"]')
    if (await count.isVisible()) {
      const countText = await count.textContent()
      expect(parseInt(countText || '0')).toBeGreaterThanOrEqual(0)
    }
  })

  test('should open notifications dropdown', async ({ page }) => {
    // Click notification bell
    await page.click('[data-testid="notification-bell"]')
    
    // Verify dropdown appears
    await expect(page.locator('[data-testid="notifications-dropdown"]')).toBeVisible()
    await expect(page.locator('text=Notifications')).toBeVisible()
  })

  test('should mark notification as read', async ({ page }) => {
    // Open notifications
    await page.click('[data-testid="notification-bell"]')
    
    // Get first unread notification
    const notification = page.locator('[data-testid="notification"]').first()
    if (await notification.locator('[data-testid="unread-dot"]').isVisible()) {
      // Click to mark as read
      await notification.click()
      
      // Verify it's now read
      await expect(notification.locator('[data-testid="unread-dot"]')).not.toBeVisible()
    }
  })

  test('should navigate to notification source', async ({ page }) => {
    // Open notifications
    await page.click('[data-testid="notification-bell"]')
    
    // Click a post notification
    const postNotification = page.locator('text=liked your post').first()
    await postNotification.click()
    
    // Verify navigation to post
    await expect(page).toHaveURL(/\/post\//)
    await expect(page.locator('[data-testid="post-card"]')).toBeVisible()
  })

  test('should mark all as read', async ({ page }) => {
    // Open notifications
    await page.click('[data-testid="notification-bell"]')
    
    // Click mark all as read
    await page.click('text=Mark all as read')
    
    // Verify all notifications are read
    const unreadDots = page.locator('[data-testid="unread-dot"]')
    await expect(unreadDots).toHaveCount(0)
    
    // Verify bell count is cleared
    await expect(page.locator('[data-testid="notification-count"]')).not.toBeVisible()
  })

  test('should show empty state', async ({ page }) => {
    // Mock empty notifications
    await page.route('**/api/notifications', route => route.fulfill({
      status: 200,
      body: JSON.stringify({ notifications: [], total: 0, unreadCount: 0 })
    }))
    
    // Open notifications
    await page.click('[data-testid="notification-bell"]')
    
    // Verify empty state
    await expect(page.locator('text=No notifications')).toBeVisible()
    await expect(page.locator('text=You\'re all caught up!')).toBeVisible()
  })
})