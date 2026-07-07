import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { AIChatWidget } from '@/components/chat/AIChatWidget'
import { getSessionId } from '@/lib/session'

// Mock session
vi.mock('@/lib/session', () => ({
  getSessionId: vi.fn(() => 'test-session-id')
}))

describe('AIChatWidget', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    
    // Default fetch mock that just returns empty object for any unknown endpoint
    global.fetch = vi.fn(async (url) => {
      return {
        json: async () => ({})
      }
    }) as any
  })

  it('sends sessionId in chat request', async () => {
    (global.fetch as any).mockImplementation(async (url: string) => {
      if (url === '/api/chat') {
        return {
          json: async () => ({ id: '1', role: 'assistant', content: 'hello' })
        }
      }
      return { json: async () => ({}) }
    })

    render(<AIChatWidget />)
    
    // Open widget
    fireEvent.click(screen.getByRole('button'))
    
    // Type and send
    const input = screen.getByPlaceholderText('Nhập câu hỏi...')
    fireEvent.change(input, { target: { value: 'hi' } })
    fireEvent.submit(input.closest('form')!)
    
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/chat', expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"sessionId":"test-session-id"')
      }))
    })
  })

  it('renders clarification payload', async () => {
    (global.fetch as any).mockImplementation(async (url: string) => {
      if (url === '/api/chat') {
        return {
          json: async () => ({
            id: '2',
            role: 'assistant',
            content: 'Which one?',
            payload: {
              type: 'clarification',
              options: ['Option A', 'Option B']
            }
          })
        }
      }
      return { json: async () => ({}) }
    })

    render(<AIChatWidget />)
    fireEvent.click(screen.getByRole('button'))
    const input = screen.getByPlaceholderText('Nhập câu hỏi...')
    fireEvent.change(input, { target: { value: 'help' } })
    fireEvent.submit(input.closest('form')!)

    await waitFor(() => {
      expect(screen.getByText('Option A')).not.toBeNull()
      expect(screen.getByText('Option B')).not.toBeNull()
    })
  })

  it('renders action_success payload with Undo button and clicks it', async () => {
    (global.fetch as any).mockImplementation(async (url: string) => {
      if (url === '/api/chat') {
        return {
          json: async () => ({
            id: '3',
            role: 'assistant',
            content: 'Added to cart.',
            payload: {
              type: 'action_success',
              action: 'add_to_cart',
              product_id: 'prod-1'
            }
          })
        }
      }
      return { json: async () => ({}) }
    })

    render(<AIChatWidget />)
    fireEvent.click(screen.getByRole('button'))
    const input = screen.getByPlaceholderText('Nhập câu hỏi...')
    fireEvent.change(input, { target: { value: 'add' } })
    fireEvent.submit(input.closest('form')!)

    await waitFor(() => {
      const undoBtn = screen.getByText('Hoàn tác (Undo)')
      expect(undoBtn).not.toBeNull()
      fireEvent.click(undoBtn)
    })
  })

  it('renders clarification payload and clicks an option', async () => {
    (global.fetch as any).mockImplementation(async (url: string) => {
      if (url === '/api/chat') {
        return {
          json: async () => ({
            id: '4',
            role: 'assistant',
            content: 'Which one?',
            payload: {
              type: 'clarification',
              options: ['Option X']
            }
          })
        }
      }
      return { json: async () => ({}) }
    })

    render(<AIChatWidget />)
    fireEvent.click(screen.getByRole('button'))
    const input = screen.getByPlaceholderText('Nhập câu hỏi...')
    fireEvent.change(input, { target: { value: 'help' } })
    fireEvent.submit(input.closest('form')!)

    await waitFor(() => {
      const optionBtn = screen.getByText('Option X')
      expect(optionBtn).not.toBeNull()
      fireEvent.click(optionBtn)
      expect(global.fetch).toHaveBeenCalledWith('/api/chat', expect.objectContaining({
        body: expect.stringContaining('"message":"Option X"')
      }))
    })
  })

  it('renders product_cards payload', async () => {
    (global.fetch as any).mockImplementation(async (url: string) => {
      if (url === '/api/chat') {
        return {
          json: async () => ({
            id: '5',
            role: 'assistant',
            content: 'Here are products:',
            payload: {
              type: 'product_cards',
              products: [
                {
                  product: { id: 'p1', name: 'Laptop Pro', priceOriginal: 20000000, priceSale: 18000000, imageUrls: ['img1.jpg'] },
                  confidence: 0.9,
                  reasoning: 'Good'
                },
                {
                  product: { id: 'p2', name: 'Laptop Basic', priceOriginal: 10000000 },
                  confidence: 0.8,
                  reasoning: 'Cheap'
                }
              ]
            }
          })
        }
      }
      return { json: async () => ({}) }
    })

    render(<AIChatWidget />)
    fireEvent.click(screen.getByRole('button'))
    const input = screen.getByPlaceholderText('Nhập câu hỏi...')
    fireEvent.change(input, { target: { value: 'show laptops' } })
    fireEvent.submit(input.closest('form')!)

    await waitFor(() => {
      expect(screen.getByText('Laptop Pro')).not.toBeNull()
      expect(screen.getByText('Laptop Basic')).not.toBeNull()
      expect(screen.getByText('No Img')).not.toBeNull()
    })
  })

  it('has a voice call button', () => {
    render(<AIChatWidget />)
    fireEvent.click(screen.getByRole('button')) // open chat
    expect(screen.getByTitle('Gọi Voice')).not.toBeNull()
  })
})
