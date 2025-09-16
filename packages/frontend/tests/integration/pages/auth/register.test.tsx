import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useRouter } from 'next/navigation'
import RegisterPage from '@/app/(routes)/auth/register/page'
import { useAuth } from '@/hooks/useAuth'

// Mock dependencies
jest.mock('next/navigation')
jest.mock('@/hooks/useAuth')

const mockUseRouter = useRouter as jest.MockedFunction<typeof useRouter>
const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>
const mockPush = jest.fn()

describe('RegisterPage', () => {
  beforeEach(() => {
    mockUseRouter.mockReturnValue({
      push: mockPush,
      back: jest.fn(),
      forward: jest.fn(),
      refresh: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn()
    } as any)

    mockUseAuth.mockReturnValue({
      user: null,
      loading: false,
      error: null,
      isInitialized: true,
      login: jest.fn(),
      register: jest.fn().mockResolvedValue(true),
      logout: jest.fn(),
      clearError: jest.fn()
    } as any)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  it('renders registration form', () => {
    render(<RegisterPage />)
    
    expect(screen.getByLabelText('Full Name')).toBeInTheDocument()
    expect(screen.getByLabelText('Username')).toBeInTheDocument()
    expect(screen.getByLabelText('Email Address')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByLabelText('Confirm Password')).toBeInTheDocument()
    expect(screen.getByLabelText('I accept the terms and conditions')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create Account' })).toBeInTheDocument()
  })

  it('validates required fields', async () => {
    render(<RegisterPage />)
    
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }))
    
    await waitFor(() => {
      expect(screen.getByText('Full Name is required')).toBeInTheDocument()
      expect(screen.getByText('Username is required')).toBeInTheDocument()
      expect(screen.getByText('Email is required')).toBeInTheDocument()
      expect(screen.getByText('Password is required')).toBeInTheDocument()
      expect(screen.getByText('Please confirm your password')).toBeInTheDocument()
      expect(screen.getByText('You must accept the terms and conditions')).toBeInTheDocument()
    })
  })

  it('validates password strength', async () => {
    render(<RegisterPage />)
    
    fireEvent.input(screen.getByLabelText('Password'), {
      target: { value: 'weak' }
    })
    
    fireEvent.blur(screen.getByLabelText('Password'))
    
    await waitFor(() => {
      expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument()
    })
  })

  it('validates password match', async () => {
    render(<RegisterPage />)
    
    fireEvent.input(screen.getByLabelText('Password'), {
      target: { value: 'Password123!' }
    })
    
    fireEvent.input(screen.getByLabelText('Confirm Password'), {
      target: { value: 'Different123!' }
    })
    
    fireEvent.blur(screen.getByLabelText('Confirm Password'))
    
    await waitFor(() => {
      expect(screen.getByText('Passwords do not match')).toBeInTheDocument()
    })
  })

  it('submits form with valid data', async () => {
    const mockRegister = jest.fn().mockResolvedValue(true)
    mockUseAuth.mockReturnValue({
      user: null,
      loading: false,
      error: null,
      isInitialized: true,
      login: jest.fn(),
      register: mockRegister,
      logout: jest.fn(),
      clearError: jest.fn()
    } as any)
    
    render(<RegisterPage />)
    
    // Fill form
    fireEvent.input(screen.getByLabelText('Full Name'), {
      target: { value: 'Test User' }
    })
    
    fireEvent.input(screen.getByLabelText('Username'), {
      target: { value: 'testuser' }
    })
    
    fireEvent.input(screen.getByLabelText('Email Address'), {
      target: { value: 'test@example.com' }
    })
    
    fireEvent.input(screen.getByLabelText('Password'), {
      target: { value: 'Password123!' }
    })
    
    fireEvent.input(screen.getByLabelText('Confirm Password'), {
      target: { value: 'Password123!' }
    })
    
    fireEvent.click(screen.getByLabelText('I accept the terms and conditions'))
    
    // Submit form
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }))
    
    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        username: 'testuser',
        email: 'test@example.com',
        password: 'Password123!',
        fullName: 'Test User'
      })
    })
    
    expect(mockPush).toHaveBeenCalledWith('/auth/verify-email')
  })

  it('shows error when registration fails', async () => {
    const mockRegister = jest.fn().mockResolvedValue(false)
    mockUseAuth.mockReturnValue({
      user: null,
      loading: false,
      error: 'Email already exists',
      isInitialized: true,
      login: jest.fn(),
      register: mockRegister,
      logout: jest.fn(),
      clearError: jest.fn()
    } as any)
    
    render(<RegisterPage />)
    
    // Fill form
    fireEvent.input(screen.getByLabelText('Full Name'), {
      target: { value: 'Test User' }
    })
    
    fireEvent.input(screen.getByLabelText('Username'), {
      target: { value: 'testuser' }
    })
    
    fireEvent.input(screen.getByLabelText('Email Address'), {
      target: { value: 'existing@example.com' }
    })
    
    fireEvent.input(screen.getByLabelText('Password'), {
      target: { value: 'Password123!' }
    })
    
    fireEvent.input(screen.getByLabelText('Confirm Password'), {
      target: { value: 'Password123!' }
    })
    
    fireEvent.click(screen.getByLabelText('I accept the terms and conditions'))
    
    // Submit form
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }))
    
    await waitFor(() => {
      expect(screen.getByText('Email already exists')).toBeInTheDocument()
    })
  })

  it('navigates to login page', () => {
    render(<RegisterPage />)
    
    fireEvent.click(screen.getByText('Sign in'))
    
    expect(mockPush).toHaveBeenCalledWith('/auth/login')
  })
})