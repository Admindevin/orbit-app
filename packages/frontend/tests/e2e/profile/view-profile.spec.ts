import { test, expect } from '@playwright/test'

test.describe('View Profile', () => {
  test.beforeEach(async ({ page }) => {
    // Login first
    await page.goto('/auth/login')
    await page.fill('input[type="email"]', 'testuser@example.com')
    await page.fill('input[type="password"]', 'Password123!')
    await page.click('button[type="submit"]')
    await page.waitForURL('/feed')
  })

  test('should view own profile', async ({ page }) => {
    // Navigate to own profile
    await page.click('[data-testid="user-menu"]')
    await page.click('text=My Profile')
    await page.waitForURL('/profile/testuser')
    
    // Verify profile information
    await expect(page.locator('text=Test User')).toBeVisible()
    await expect(page.locator('text=@testuser')).toBeVisible()
    await expect(page.locator('text=Bio:')).toBeVisible()
    await expect(page.locator('text=Posts')).toBeVisible()
    await expect(page.locator('text=Followers')).toBeVisible()
    await expect(page.locator('text=Following')).toBeVisible()
  })

  test('should view another user profile', async ({ page }) => {
    // Navigate to another user's profile via search or feed
    await page.fill('input[placeholder="Search..."]', 'janesmith')
    await page.click('text=Jane Smith')
    await page.waitForURL('/profile/janesmith')
    
    // Verify profile information
    await expect(page.locator('text=Jane Smith')).toBeVisible()
    await expect(page.locator('text=@janesmith')).toBeVisible()
    
    // Verify follow button (should not be following)
    await expect(page.locator('text=Follow')).toBeVisible()
  })

  test('should view profile posts', async ({ page }) => {
    // Navigate to a profile
    await page.goto('/profile/testuser')
    
    // Verify posts are displayed
    const posts = page.locator('[data-testid="post-card"]')
    await expect(posts).toHaveCountGreaterThan(0)
    
    // Verify post content and interactions
    const firstPost = posts.first()
    await expect(firstPost.locator('[data-testid="post-content"]')).toBeVisible()
    await expect(firstPost.locator('[data-testid="like-button"]')).toBeVisible()
    await expect(firstPost.locator('[data-testid="comment-button"]')).toBeVisible()
  })

  test('should view profile media', async ({ page }) => {
    // Navigate to profile
    await page.goto('/profile/testuser')
    
    // Click media tab
    await page.click('text=Media')
    
    // Verify media posts are displayed
    const mediaPosts = page.locator('[data-testid="media-post"]')
    await expect(mediaPosts).toHaveCountGreaterThan(0)
    
    // Verify images are visible
    await expect(mediaPosts.first().locator('img')).toBeVisible()
  })

  test('should view profile followers/following', async ({ page }) => {
    // Navigate to profile
    await page.goto('/profile/testuser')
    
    // Click followers
    await page.click('text=Followers')
    await expect(page.locator('text=Followers')).toBeVisible()
    
    // Verify followers list
    const followers = page.locator('[data-testid="user-card"]')
    await expect(followers).toHaveCountGreaterThan(0)
    
    // Click following
    await page.click('text=Following')
    await expect(page.locator('text=Following')).toBeVisible()
    
    // Verify following list
    const following = page.locator('[data-testid="user-card"]')
    await expect(following).toHaveCountGreaterThan(0)
  })
})