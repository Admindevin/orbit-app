import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useRouter } from 'next/navigation'
import LoginPage from '@/app/(routes)/auth/login/page'
import { useAuth } from '@/hooks/useAuth'

// Mock dependencies
jest.mock('next/navigation')
jest.mock('@/hooks/useAuth')

const mockUseRouter = useRouter as jest.MockedFunction<typeof useRouter>
const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>
const mockPush = jest.fn()

describe('LoginPage', () => {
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
      login: jest.fn().mockResolvedValue(true),
      register: jest.fn(),
      logout: jest.fn(),
      clearError: jest.fn()
    } as any)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  it('renders login form', () => {
    render(<LoginPage />)
    
    expect(screen.getByLabelText('Email Address')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument()
    expect(screen.getByText('Forgot password?')).toBeInTheDocument()
    expect(screen.getByText("Don't have an account?")).toBeInTheDocument()
  })

  it('validates required fields', async () => {
    render(<LoginPage />)
    
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }))
    
    await waitFor(() => {
      expect(screen.getByText('Email is required')).toBeInTheDocument()
      expect(screen.getByText('Password is required')).toBeInTheDocument()
    })
  })

  it('validates email format', async () => {
    render(<LoginPage />)
    
    fireEvent.input(screen.getByLabelText('Email Address'), {
      target: { value: 'invalid-email' }
    })
    
    fireEvent.blur(screen.getByLabelText('Email Address'))
    
    await waitFor(() => {
      expect(screen.getByText('Please enter a valid email')).toBeInTheDocument()
    })
  })

  it('submits form with valid data', async () => {
    const mockLogin = jest.fn().mockResolvedValue(true)
    mockUseAuth.mockReturnValue({
      user: null,
      loading: false,
      error: null,
      isInitialized: true,
      login: mockLogin,
      register: jest.fn(),
      logout: jest.fn(),
      clearError: jest.fn()
    } as any)
    
    render(<LoginPage />)
    
    fireEvent.input(screen.getByLabelText('Email Address'), {
      target: { value: 'test@example.com' }
    })
    
    fireEvent.input(screen.getByLabelText('Password'), {
      target: { value: 'Password123!' }
    })
    
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }))
    
    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'Password123!'
      })
    })
    
    expect(mockPush).toHaveBeenCalledWith('/feed')
  })

  it('shows error when login fails', async () => {
    const mockLogin = jest.fn().mockResolvedValue(false)
    mockUseAuth.mockReturnValue({
      user: null,
      loading: false,
      error: 'Invalid credentials',
      isInitialized: true,
      login: mockLogin,
      register: jest.fn(),
      logout: jest.fn(),
      clearError: jest.fn()
    } as any)
    
    render(<LoginPage />)
    
    fireEvent.input(screen.getByLabelText('Email Address'), {
      target: { value: 'test@example.com' }
    })
    
    fireEvent.input(screen.getByLabelText('Password'), {
      target: { value: 'wrongpassword' }
    })
    
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }))
    
    await waitFor(() => {
      expect(screen.getByText('Invalid credentials')).toBeInTheDocument()
    })
  })

  it('shows loading state during login', async () => {
    mockUseAuth.mockReturnValue({
      user: null,
      loading: true,
      error: null,
      isInitialized: true,
      login: jest.fn(),
      register: jest.fn(),
      logout: jest.fn(),
      clearError: jest.fn()
    } as any)
    
    render(<LoginPage />)
    
    expect(screen.getByTestId('loading-spinner')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign In' })).toBeDisabled()
  })

  it('navigates to register page', () => {
    render(<LoginPage />)
    
    fireEvent.click(screen.getByText('Sign up'))
    
    expect(mockPush).toHaveBeenCalledWith('/auth/register')
  })

  it('navigates to forgot password page', () => {
    render(<LoginPage />)
    
    fireEvent.click(screen.getByText('Forgot password?'))
    
    expect(mockPush).toHaveBeenCalledWith('/auth/forgot-password')
  })
})