import { api } from '@/lib/api'
import axios from 'axios'

// Mock axios
jest.mock('axios')
const mockedAxios = axios as jest.Mocked<typeof axios>

describe('API Client', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    localStorage.clear()
  })

  it('creates instance with correct base URL', () => {
    expect(api.getBaseURL()).toBe('http://localhost:3001/api')
  })

  it('sets base URL correctly', () => {
    api.setBaseURL('https://api.example.com')
    expect(api.getBaseURL()).toBe('https://api.example.com')
  })

  it('adds authorization header when token exists', async () => {
    localStorage.setItem('authToken', 'test-token')
    
    mockedAxios.get.mockResolvedValueOnce({ data: {} })
    
    await api.get('/test')
    
    expect(mockedAxios.get).toHaveBeenCalledWith(
      'http://localhost:3001/api/test',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer test-token'
        })
      })
    )
  })

  it('handles successful requests', async () => {
    const responseData = { data: 'test' }
    mockedAxios.get.mockResolvedValueOnce({ data: responseData })
    
    const result = await api.get('/test')
    expect(result).toEqual(responseData)
  })

  it('handles request errors', async () => {
    const error = new Error('Request failed')
    mockedAxios.get.mockRejectedValueOnce(error)
    
    await expect(api.get('/test')).rejects.toThrow('Request failed')
  })

  it('handles 401 errors by clearing token', async () => {
    localStorage.setItem('authToken', 'test-token')
    
    const error = new Error('Unauthorized')
    ;(error as any).response = { status: 401 }
    mockedAxios.get.mockRejectedValueOnce(error)
    
    try {
      await api.get('/test')
    } catch (e) {
      // Expected to throw
    }
    
    expect(localStorage.getItem('authToken')).toBeNull()
  })

  it('handles file upload with progress', async () => {
    const formData = new FormData()
    formData.append('file', new Blob(['test']))
    
    const onProgress = jest.fn()
    mockedAxios.post.mockResolvedValueOnce({ data: {} })
    
    await api.upload('/upload', formData, onProgress)
    
    expect(mockedAxios.post).toHaveBeenCalledWith(
      'http://localhost:3001/api/upload',
      formData,
      expect.objectContaining({
        headers: expect.objectContaining({
          'Content-Type': 'multipart/form-data'
        }),
        onUploadProgress: expect.any(Function)
      })
    )
  })

  it('creates cancel token', () => {
    const cancelToken = api.createCancelToken()
    expect(cancelToken).toHaveProperty('token')
    expect(cancelToken).toHaveProperty('cancel')
  })

  it('handles different HTTP methods', async () => {
    mockedAxios.post.mockResolvedValueOnce({ data: {} })
    mockedAxios.put.mockResolvedValueOnce({ data: {} })
    mockedAxios.patch.mockResolvedValueOnce({ data: {} })
    mockedAxios.delete.mockResolvedValueOnce({ data: {} })
    
    await api.post('/test', { data: 'test' })
    await api.put('/test', { data: 'test' })
    await api.patch('/test', { data: 'test' })
    await api.delete('/test')
    
    expect(mockedAxios.post).toHaveBeenCalled()
    expect(mockedAxios.put).toHaveBeenCalled()
    expect(mockedAxios.patch).toHaveBeenCalled()
    expect(mockedAxios.delete).toHaveBeenCalled()
  })
})