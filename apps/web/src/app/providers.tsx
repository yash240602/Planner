'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { io, Socket } from 'socket.io-client'

interface User {
  id: string
  name: string
  email: string
  timezone: string
  createdAt: string
}

interface AuthContextType {
  user: User | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
  loading: boolean
}

interface WebSocketContextType {
  socket: Socket | null
  connected: boolean
  notifications: any[]
  clearNotifications: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)
const WebSocketContext = createContext<WebSocketContextType | undefined>(undefined)

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export function useWebSocket() {
  const context = useContext(WebSocketContext)
  if (context === undefined) {
    throw new Error('useWebSocket must be used within a WebSocketProvider')
  }
  return context
}

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    // Check for stored token on mount
    const storedToken = localStorage.getItem('gate-tracker-token')
    if (storedToken) {
      setToken(storedToken)
      fetchUserProfile(storedToken)
    } else {
      setLoading(false)
    }
  }, [])

  const fetchUserProfile = async (authToken: string) => {
    try {
      const response = await fetch('/api/auth/profile', {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setUser(data.data.user)
      } else {
        // Token is invalid
        localStorage.removeItem('gate-tracker-token')
        setToken(null)
      }
    } catch (error) {
      console.error('Failed to fetch user profile:', error)
      localStorage.removeItem('gate-tracker-token')
      setToken(null)
    } finally {
      setLoading(false)
    }
  }

  const login = async (email: string, password: string) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Login failed')
    }

    const { user: userData, token: authToken } = data.data
    setUser(userData)
    setToken(authToken)
    localStorage.setItem('gate-tracker-token', authToken)
  }

  const register = async (name: string, email: string, password: string) => {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, email, password }),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Registration failed')
    }

    const { user: userData, token: authToken } = data.data
    setUser(userData)
    setToken(authToken)
    localStorage.setItem('gate-tracker-token', authToken)
  }

  const logout = () => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('gate-tracker-token')
    router.push('/auth/login')
  }

  return (
    <AuthContext.Provider value={{
      user,
      token,
      login,
      register,
      logout,
      loading,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

function WebSocketProvider({ children }: { children: ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null)
  const [connected, setConnected] = useState(false)
  const [notifications, setNotifications] = useState<any[]>([])
  const { token, user } = useAuth()

  useEffect(() => {
    if (token && user) {
      const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001'
      // Secure: Pass token as query parameter for pre-authentication
      const newSocket = io(`${wsUrl}/ws/student`, {
        transports: ['websocket'],
        query: { token },
        timeout: 10000,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      })

      newSocket.on('connect', () => {
        setConnected(true)
        console.log('WebSocket connected securely')
      })

      newSocket.on('disconnect', () => {
        setConnected(false)
      })

      newSocket.on('message', (message) => {
        try {
          const data = JSON.parse(message)
          
          if (data.type === 'NOTIFICATION' || data.type === 'GIRLFRIEND_COMMENT' || data.type === 'ACHIEVEMENT_EARNED') {
            setNotifications(prev => [data, ...prev.slice(0, 9)]) // Keep last 10 notifications
          }
        } catch (error) {
          console.error('WebSocket message parse error:', error)
        }
      })

      setSocket(newSocket)

      return () => {
        newSocket.close()
      }
    }
  }, [token, user])

  const clearNotifications = () => {
    setNotifications([])
  }

  return (
    <WebSocketContext.Provider value={{
      socket,
      connected,
      notifications,
      clearNotifications,
    }}>
      {children}
    </WebSocketContext.Provider>
  )
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <WebSocketProvider>
        {children}
      </WebSocketProvider>
    </AuthProvider>
  )
}