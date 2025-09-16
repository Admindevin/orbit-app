import { test, expect } from '@playwright/test'

test.describe('Conversation Management', () => {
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

  test('should start a new conversation', async ({ page }) => {
    // Click new conversation button
    await page.click('[data-testid="new-conversation"]')
    
    // Search for user
    await page.fill('input[placeholder="Search users..."]', 'jane')
    await page.click('text=Jane Smith')
    
    // Send first message
    await page.fill('input[placeholder="Type a message..."]', 'Hello Jane!')
    await page.click('button[type="submit"]')
    
    // Verify conversation appears in list
    await expect(page.locator('text=Jane Smith')).toBeVisible()
  })

  test('should mark messages as read', async ({ page }) => {
    // Select a conversation with unread messages
    const conversation = page.locator('text=John Doe').first()
    const unreadCount = await conversation.locator('[data-testid="unread-count"]').textContent()
    
    if (unreadCount && parseInt(unreadCount) > 0) {
      // Open conversation
      await conversation.click()
      
      // Verify messages are marked as read
      await expect(conversation.locator('[data-testid="unread-count"]')).toHaveText('0')
    }
  })

  test('should delete a conversation', async ({ page }) => {
    // Right-click on conversation or open context menu
    const conversation = page.locator('text=John Doe').first()
    await conversation.click({ button: 'right' })
    
    // Click delete option
    await page.click('text=Delete Conversation')
    await page.click('text=Confirm')
    
    // Verify conversation is removed
    await expect(conversation).not.toBeVisible()
  })

  test('should search and filter conversations', async ({ page }) => {
    // Use search functionality
    await page.fill('input[placeholder="Search conversations..."]', 'john')
    
    // Verify only matching conversations appear
    await expect(page.locator('text=John Doe')).toBeVisible()
    await expect(page.locator('text=Jane Smith')).not.toBeVisible()
  })

  test('should show typing indicators', async ({ page }) => {
    // Select a conversation
    await page.click('text=John Doe')
    
    // Mock typing indicator (this would normally come from WebSocket)
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('typing', { 
        detail: { userId: 'john-doe-id', isTyping: true } 
      }))
    })
    
    // Verify typing indicator appears
    await expect(page.locator('text=John is typing...')).toBeVisible()
  })
})