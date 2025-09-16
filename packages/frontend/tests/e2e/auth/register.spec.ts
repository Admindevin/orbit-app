import { test, expect } from '@playwright/test'

test.describe('Registration Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/register')
  })

  test('should register successfully with valid data', async ({ page }) => {
    // Fill registration form
    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[name="username"]', 'testuser')
    await page.fill('input[name="email"]', `test${Date.now()}@example.com`)
    await page.fill('input[name="password"]', 'Password123!')
    await page.fill('input[name="confirmPassword"]', 'Password123!')
    await page.check('input[name="acceptTerms"]')
    
    // Submit form
    await page.click('button[type="submit"]')
    
    // Wait for navigation to verification page
    await page.waitForURL('/auth/verify-email')
    await expect(page.locator('text=Verify your email')).toBeVisible()
  })

  test('should show error for existing email', async ({ page }) => {
    // Fill with existing email
    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[name="username"]', 'testuser')
    await page.fill('input[name="email"]', 'existing@example.com')
    await page.fill('input[name="password"]', 'Password123!')
    await page.fill('input[name="confirmPassword"]', 'Password123!')
    await page.check('input[name="acceptTerms"]')
    
    // Submit form
    await page.click('button[type="submit"]')
    
    // Verify error message
    await expect(page.locator('text=Email already exists')).toBeVisible()
  })

  test('should validate password strength', async ({ page }) => {
    // Fill with weak password
    await page.fill('input[name="password"]', 'weak')
    await page.blur('input[name="password"]')
    
    // Verify validation message
    await expect(page.locator('text=Password must be at least 8 characters')).toBeVisible()
  })

  test('should validate password match', async ({ page }) => {
    // Fill with mismatched passwords
    await page.fill('input[name="password"]', 'Password123!')
    await page.fill('input[name="confirmPassword"]', 'Different123!')
    await page.blur('input[name="confirmPassword"]')
    
    // Verify validation message
    await expect(page.locator('text=Passwords do not match')).toBeVisible()
  })

  test('should require terms acceptance', async ({ page }) => {
    // Fill form but don't accept terms
    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[name="username"]', 'testuser')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'Password123!')
    await page.fill('input[name="confirmPassword"]', 'Password123!')
    
    // Submit form
    await page.click('button[type="submit"]')
    
    // Verify validation message
    await expect(page.locator('text=You must accept the terms and conditions')).toBeVisible()
  })
})