import { test, expect } from '@playwright/test'

test.describe('Create Post', () => {
  test.beforeEach(async ({ page }) => {
    // Login first
    await page.goto('/auth/login')
    await page.fill('input[type="email"]', 'testuser@example.com')
    await page.fill('input[type="password"]', 'Password123!')
    await page.click('button[type="submit"]')
    await page.waitForURL('/feed')
  })

  test('should create a text post successfully', async ({ page }) => {
    const postContent = `Test post ${Date.now()}`
    
    // Fill post form
    await page.fill('textarea[placeholder="What\'s happening?"]', postContent)
    
    // Submit post
    await page.click('button:has-text("Post")')
    
    // Verify post appears in feed
    await expect(page.locator(`text=${postContent}`).first()).toBeVisible()
  })

  test('should create a post with image', async ({ page }) => {
    const postContent = `Post with image ${Date.now()}`
    
    // Fill post content
    await page.fill('textarea[placeholder="What\'s happening?"]', postContent)
    
    // Upload image
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles('./tests/fixtures/test-image.jpg')
    
    // Verify image preview
    await expect(page.locator('img[alt="Media preview"]')).toBeVisible()
    
    // Submit post
    await page.click('button:has-text("Post")')
    
    // Verify post with image appears
    await expect(page.locator(`text=${postContent}`)).toBeVisible()
    await expect(page.locator('img[alt="Post media"]')).toBeVisible()
  })

  test('should show character limit validation', async ({ page }) => {
    const longContent = 'a'.repeat(1001)
    
    // Fill with long content
    await page.fill('textarea[placeholder="What\'s happening?"]', longContent)
    
    // Verify character limit warning
    await expect(page.locator('text=1000/1000 characters')).toBeVisible()
    await expect(page.locator('text=1 character over limit')).toBeVisible()
    
    // Verify submit is disabled
    await expect(page.locator('button:has-text("Post")')).toBeDisabled()
  })

  test('should handle post creation errors', async ({ page }) => {
    // Mock API failure
    await page.route('**/api/posts', route => route.fulfill({
      status: 500,
      body: JSON.stringify({ error: 'Post creation failed' })
    }))
    
    // Try to create post
    await page.fill('textarea[placeholder="What\'s happening?"]', 'Test post that will fail')
    await page.click('button:has-text("Post")')
    
    // Verify error message
    await expect(page.locator('text=Failed to create post')).toBeVisible()
  })
})