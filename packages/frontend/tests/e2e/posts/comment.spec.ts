import { test, expect } from '@playwright/test'

test.describe('Post Comments', () => {
  test.beforeEach(async ({ page }) => {
    // Login first
    await page.goto('/auth/login')
    await page.fill('input[type="email"]', 'testuser@example.com')
    await page.fill('input[type="password"]', 'Password123!')
    await page.click('button[type="submit"]')
    await page.waitForURL('/feed')
  })

  test('should add a comment to a post', async ({ page }) => {
    const commentText = `Test comment ${Date.now()}`
    
    // Open comments on first post
    const post = page.locator('[data-testid="post-card"]').first()
    await post.locator('[data-testid="comment-button"]').click()
    
    // Fill comment form
    await page.fill('textarea[placeholder="Write a comment..."]', commentText)
    await page.click('button:has-text("Comment")')
    
    // Verify comment appears
    await expect(page.locator(`text=${commentText}`)).toBeVisible()
    
    // Verify comment count increased
    const initialCount = await post.locator('[data-testid="comment-count"]').textContent()
    await expect(post.locator('[data-testid="comment-count"]')).toHaveText(
      (parseInt(initialCount || '0') + 1).toString()
    )
  })

  test('should like a comment', async ({ page }) => {
    // Open comments
    const post = page.locator('[data-testid="post-card"]').first()
    await post.locator('[data-testid="comment-button"]').click()
    
    // Get first comment and like it
    const comment = page.locator('[data-testid="comment"]').first()
    const initialLikes = await comment.locator('[data-testid="comment-like-count"]').textContent()
    
    await comment.locator('[data-testid="comment-like-button"]').click()
    
    // Verify like count increased
    await expect(comment.locator('[data-testid="comment-like-count"]')).toHaveText(
      (parseInt(initialLikes || '0') + 1).toString()
    )
  })

  test('should reply to a comment', async ({ page }) => {
    const replyText = `Test reply ${Date.now()}`
    
    // Open comments
    const post = page.locator('[data-testid="post-card"]').first()
    await post.locator('[data-testid="comment-button"]').click()
    
    // Click reply on first comment
    const comment = page.locator('[data-testid="comment"]').first()
    await comment.locator('[data-testid="reply-button"]').click()
    
    // Fill reply form
    await page.fill('textarea[placeholder="Write a reply..."]', replyText)
    await page.click('button:has-text("Reply")')
    
    // Verify reply appears
    await expect(page.locator(`text=${replyText}`)).toBeVisible()
  })

  test('should show validation for empty comment', async ({ page }) => {
    // Open comments
    const post = page.locator('[data-testid="post-card"]').first()
    await post.locator('[data-testid="comment-button"]').click()
    
    // Try to submit empty comment
    await page.click('button:has-text("Comment")')
    
    // Verify validation message
    await expect(page.locator('text=Comment cannot be empty')).toBeVisible()
  })
})