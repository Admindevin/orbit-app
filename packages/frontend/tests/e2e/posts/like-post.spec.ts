import { test, expect } from '@playwright/test'

test.describe('Like Post', () => {
  test.beforeEach(async ({ page }) => {
    // Login first
    await page.goto('/auth/login')
    await page.fill('input[type="email"]', 'testuser@example.com')
    await page.fill('input[type="password"]', 'Password123!')
    await page.click('button[type="submit"]')
    await page.waitForURL('/feed')
  })

  test('should like a post', async ({ page }) => {
    // Find first post and get initial like count
    const post = page.locator('[data-testid="post-card"]').first()
    const initialLikes = await post.locator('[data-testid="like-count"]').textContent()
    
    // Like the post
    await post.locator('[data-testid="like-button"]').click()
    
    // Verify like count increased
    await expect(post.locator('[data-testid="like-count"]')).toHaveText(
      (parseInt(initialLikes || '0') + 1).toString()
    )
    
    // Verify like button is active
    await expect(post.locator('[data-testid="like-button"]')).toHaveClass(/text-red-600/)
  })

  test('should unlike a post', async ({ page }) => {
    // Find a post that's already liked
    const post = page.locator('[data-testid="post-card"]').first()
    await post.locator('[data-testid="like-button"]').click() // Like first
    const initialLikes = await post.locator('[data-testid="like-count"]').textContent()
    
    // Unlike the post
    await post.locator('[data-testid="like-button"]').click()
    
    // Verify like count decreased
    await expect(post.locator('[data-testid="like-count"]')).toHaveText(
      (parseInt(initialLikes || '0') - 1).toString()
    )
    
    // Verify like button is not active
    await expect(post.locator('[data-testid="like-button"]')).not.toHaveClass(/text-red-600/)
  })

  test('should persist likes across page refreshes', async ({ page }) => {
    // Like a post
    const post = page.locator('[data-testid="post-card"]').first()
    await post.locator('[data-testid="like-button"]').click()
    
    // Refresh page
    await page.reload()
    
    // Verify like is still there
    await expect(post.locator('[data-testid="like-button"]')).toHaveClass(/text-red-600/)
  })

  test('should show like animation', async ({ page }) => {
    const post = page.locator('[data-testid="post-card"]').first()
    
    // Like the post and verify animation
    await post.locator('[data-testid="like-button"]').click()
    await expect(post.locator('[data-testid="like-animation"]')).toBeVisible()
  })
})