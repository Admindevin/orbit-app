import { test, expect } from '@playwright/test'

test.describe('Global Search', () => {
  test.beforeEach(async ({ page }) => {
    // Login first
    await page.goto('/auth/login')
    await page.fill('input[type="email"]', 'testuser@example.com')
    await page.fill('input[type="password"]', 'Password123!')
    await page.click('button[type="submit"]')
    await page.waitForURL('/feed')
  })

  test('should search for users', async ({ page }) => {
    const searchQuery = 'john'
    
    // Use search input
    await page.fill('input[placeholder="Search..."]', searchQuery)
    await page.waitForTimeout(500) // Wait for debounce
    
    // Verify search results
    await expect(page.locator('[data-testid="search-results"]')).toBeVisible()
    await expect(page.locator('text=John Doe')).toBeVisible()
    await expect(page.locator('text=Users')).toBeVisible()
  })

  test('should search for posts', async ({ page }) => {
    const searchQuery = 'test'
    
    // Use search input
    await page.fill('input[placeholder="Search..."]', searchQuery)
    await page.waitForTimeout(500)
    
    // Switch to posts tab
    await page.click('text=Posts')
    
    // Verify post results
    await expect(page.locator('[data-testid="post-card"]')).toHaveCountGreaterThan(0)
    await expect(page.locator('text=Posts matching "test"')).toBeVisible()
  })

  test('should show trending searches', async ({ page }) => {
    // Click search input to see trending
    await page.click('input[placeholder="Search..."]')
    
    // Verify trending topics appear
    await expect(page.locator('text=Trending Searches')).toBeVisible()
    await expect(page.locator('[data-testid="trending-topic"]')).toHaveCountGreaterThan(0)
  })

  test('should clear search results', async ({ page }) => {
    // Perform a search
    await page.fill('input[placeholder="Search..."]', 'test')
    await page.waitForTimeout(500)
    
    // Clear search
    await page.click('[data-testid="clear-search"]')
    
    // Verify results are cleared
    await expect(page.locator('[data-testid="search-results"]')).not.toBeVisible()
    await expect(page.locator('input[placeholder="Search..."]')).toHaveValue('')
  })

  test('should handle search errors', async ({ page }) => {
    // Mock API failure
    await page.route('**/api/search*', route => route.fulfill({
      status: 500,
      body: JSON.stringify({ error: 'Search failed' })
    }))
    
    // Try to search
    await page.fill('input[placeholder="Search..."]', 'test')
    await page.waitForTimeout(500)
    
    // Verify error message
    await expect(page.locator('text=Search failed')).toBeVisible()
  })
})