import { test, expect } from '@playwright/test'

test.describe('Send Messages', () => {
  test.beforeEach(async ({ page }) => {
    // Login first
    await page.goto('/auth/login')
    await page.fill('input[type="email"]', 'testuser@example.com')
    await page.fill('input[type="password"]', 'Password123!')
    await page.click('button[type="submit"]')
    await page.waitForURL('/feed')
    
    // Navigate to messages
    await page.click('text=Messages')
    await page.waitForURL('/messages')
  })

  test('should send a text message', async ({ page }) => {
    const messageText = `Test message ${Date.now()}`
    
    // Select a conversation or start new
    await page.click('text=John Doe') // Assuming John Doe exists
    
    // Send message
    await page.fill('input[placeholder="Type a message..."]', messageText)
    await page.click('button[type="submit"]')
    
    // Verify message appears
    await expect(page.locator(`text=${messageText}`)).toBeVisible()
  })

  test('should send message with emoji', async ({ page }) => {
    // Select conversation
    await page.click('text=John Doe')
    
    // Open emoji picker and select an emoji
    await page.click('[data-testid="emoji-picker"]')
    await page.click('text=😊')
    
    // Send message
    await page.click('button[type="submit"]')
    
    // Verify emoji appears
    await expect(page.locator('text=😊')).toBeVisible()
  })

  test('should show message delivery status', async ({ page }) => {
    const messageText = `Test message ${Date.now()}`
    
    // Select conversation
    await page.click('text=John Doe')
    
    // Send message
    await page.fill('input[placeholder="Type a message..."]', messageText)
    await page.click('button[type="submit"]')
    
    // Verify delivery status (sent, delivered, read)
    await expect(page.locator('[data-testid="message-status"]').last()).toHaveText('Sent')
  })

  test('should handle message sending errors', async ({ page }) => {
    // Mock API failure
    await page.route('**/api/messages/**', route => route.fulfill({
      status: 500,
      body: JSON.stringify({ error: 'Message sending failed' })
    }))
    
    // Select conversation
    await page.click('text=John Doe')
    
    // Try to send message
    await page.fill('input[placeholder="Type a message..."]', 'Test message')
    await page.click('button[type="submit"]')
    
    // Verify error message
    await expect(page.locator('text=Failed to send message')).toBeVisible()
  })
})