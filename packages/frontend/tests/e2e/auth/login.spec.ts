import { test, expect } from '@playwright/test'

test.describe('Login Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/login')
  })

  test('should login successfully with valid credentials', async ({ page }) => {
    // Fill login form
    await page.fill('input[type="email"]', 'testuser@example.com')
    await page.fill('input[type="password"]', 'Password123!')
    
    // Submit form
    await page.click('button[type="submit"]')
    
    // Wait for navigation and verify success
    await page.waitForURL('/feed')
    await expect(page).toHaveURL('/feed')
    await expect(page.locator('text=Welcome to your feed')).toBeVisible()
  })

  test('should show error with invalid credentials', async ({ page }) => {
    // Fill with invalid credentials
    await page.fill('input[type="email"]', 'invalid@example.com')
    await page.fill('input[type="password"]', 'wrongpassword')
    
    // Submit form
    await page.click('button[type="submit"]')
    
    // Verify error message
    await expect(page.locator('text=Invalid email or password')).toBeVisible()
    await expect(page).toHaveURL('/auth/login')
  })

  test('should validate required fields', async ({ page }) => {
    // Try to submit empty form
    await page.click('button[type="submit"]')
    
    // Verify validation messages
    await expect(page.locator('text=Email is required')).toBeVisible()
    await expect(page.locator('text=Password is required')).toBeVisible()
  })

  test('should navigate to register page', async ({ page }) => {
    // Click register link
    await page.click('text=Create an account')
    
    // Verify navigation
    await expect(page).toHaveURL('/auth/register')
  })

  test('should navigate to forgot password', async ({ page }) => {
    // Click forgot password link
    await page.click('text=Forgot password?')
    
    // Verify navigation
    await expect(page).toHaveURL('/auth/forgot-password')
  })

  test('should persist login after refresh', async ({ page }) => {
    // Login successfully
    await page.fill('input[type="email"]', 'testuser@example.com')
    await page.fill('input[type="password"]', 'Password123!')
    await page.click('button[type="submit"]')
    await page.waitForURL('/feed')
    
    // Refresh page
    await page.reload()
    
    // Verify still logged in
    await expect(page).toHaveURL('/feed')
    await expect(page.locator('text=Welcome to your feed')).toBeVisible()
  })
})