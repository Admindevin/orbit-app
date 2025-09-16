import { test, expect } from '@playwright/test'

test.describe('Edit Profile', () => {
  test.beforeEach(async ({ page }) => {
    // Login first
    await page.goto('/auth/login')
    await page.fill('input[type="email"]', 'testuser@example.com')
    await page.fill('input[type="password"]', 'Password123!')
    await page.click('button[type="submit"]')
    await page.waitForURL('/feed')
    
    // Navigate to own profile
    await page.click('[data-testid="user-menu"]')
    await page.click('text=My Profile')
    await page.waitForURL('/profile/testuser')
  })

  test('should edit profile bio', async ({ page }) => {
    const newBio = `New bio ${Date.now()}`
    
    // Click edit profile
    await page.click('text=Edit Profile')
    
    // Update bio
    await page.fill('textarea[name="bio"]', newBio)
    await page.click('text=Save Changes')
    
    // Verify bio is updated
    await expect(page.locator(`text=${newBio}`)).toBeVisible()
  })

  test('should update profile picture', async ({ page }) => {
    // Click edit profile
    await page.click('text=Edit Profile')
    
    // Upload new profile picture
    const fileInput = page.locator('input[type="file"]').first()
    await fileInput.setInputFiles('./tests/fixtures/profile-picture.jpg')
    
    // Save changes
    await page.click('text=Save Changes')
    
    // Verify profile picture is updated (check for new image source)
    await expect(page.locator('[data-testid="profile-picture"]')).toBeVisible()
  })

  test('should update website and location', async ({ page }) => {
    const website = 'https://example.com'
    const location = 'New York, USA'
    
    // Click edit profile
    await page.click('text=Edit Profile')
    
    // Update website and location
    await page.fill('input[name="website"]', website)
    await page.fill('input[name="location"]', location)
    await page.click('text=Save Changes')
    
    // Verify updates
    await expect(page.locator(`text=${website}`)).toBeVisible()
    await expect(page.locator(`text=${location}`)).toBeVisible()
  })

  test('should validate website URL format', async ({ page }) => {
    // Click edit profile
    await page.click('text=Edit Profile')
    
    // Enter invalid URL
    await page.fill('input[name="website"]', 'invalid-url')
    await page.blur('input[name="website"]')
    
    // Verify validation error
    await expect(page.locator('text=Please enter a valid URL')).toBeVisible()
    
    // Verify save is disabled
    await expect(page.locator('text=Save Changes')).toBeDisabled()
  })

  test('should handle profile update errors', async ({ page }) => {
    // Mock API failure
    await page.route('**/api/profile', route => route.fulfill({
      status: 500,
      body: JSON.stringify({ error: 'Profile update failed' })
    }))
    
    // Click edit profile
    await page.click('text=Edit Profile')
    
    // Make a change
    await page.fill('textarea[name="bio"]', 'Test bio that will fail')
    await page.click('text=Save Changes')
    
    // Verify error message
    await expect(page.locator('text=Failed to update profile')).toBeVisible()
  })
})