'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  HeartIcon, 
  FireIcon, 
  TrophyIcon, 
  ClockIcon,
  ChatBubbleLeftIcon,
  CalendarIcon,
  BoltIcon,
  AcademicCapIcon
} from '@heroicons/react/24/outline'
import { io, Socket } from 'socket.io-client'
import toast from 'react-hot-toast'

interface ProgressData {
  studentName: string
  girlfriendName: string
  permissions: {
    viewProgress: boolean
    viewAchievements: boolean
    addComments: boolean
    viewCalendar: boolean
  }
  stats: {
    totalSessions: number
    totalStudyBlocks: number
    totalMinutes: number
    currentStreak: number
    averageSessionLength: number
  }
  recentSessions: Array<{
    date: string
    studyBlocks: number
    totalMinutes: number
    dailyWin?: string
    gymTiming: string
  }>
  achievements: Array<{
    id: string
    badgeType: string
    celebrationMessage: string
    earnedAt: string
  }>
  lastUpdated: string
}

export default function GirlfriendDashboard() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token')
  
  const [progressData, setProgressData] = useState<ProgressData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [socket, setSocket] = useState<Socket | null>(null)
  const [connected, setConnected] = useState(false)
  const [comment, setComment] = useState('')
  const [isSubmittingComment, setIsSubmittingComment] = useState(false)
  const [realtimeUpdates, setRealtimeUpdates] = useState<any[]>([])

  useEffect(() => {
    if (!token) {
      setError('No sharing token provided. Please check your link.')
      setLoading(false)
      return
    }

    fetchProgressData()
    setupWebSocket()
  }, [token])

  const fetchProgressData = async () => {
    try {
      const response = await fetch(`/api/girlfriend/progress/${token}`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch progress data')
      }

      const data = await response.json()
      setProgressData(data.data)
    } catch (err: any) {
      setError(err.message || 'Failed to load progress data')
    } finally {
      setLoading(false)
    }
  }

  const setupWebSocket = () => {
    if (!token) return

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001'
    const newSocket = io(`${wsUrl}/ws/girlfriend/${token}`, {
      transports: ['websocket'],
      timeout: 10000,
    })

    newSocket.on('connect', () => {
      setConnected(true)
      console.log('Connected to boyfriend\'s progress updates')
    })

    newSocket.on('disconnect', () => {
      setConnected(false)
    })

    newSocket.on('PROGRESS_UPDATE', (data) => {
      setRealtimeUpdates(prev => [data, ...prev.slice(0, 4)]) // Keep last 5 updates
      
      if (data.type === 'ACHIEVEMENT_EARNED') {
        toast.success(`🎉 ${progressData?.studentName} earned a new achievement!`)
      } else if (data.type === 'STUDY_SESSION_UPDATED') {
        toast.success(`📚 ${progressData?.studentName} completed a study session!`)
      }
      
      // Refresh data after updates
      fetchProgressData()
    })

    newSocket.on('AUTH_SUCCESS', (data) => {
      console.log('Authenticated successfully:', data.message)
    })

    newSocket.on('AUTH_ERROR', (data) => {
      setError(data.message)
      setConnected(false)
    })

    setSocket(newSocket)

    return () => {
      newSocket.close()
    }
  }

  const submitComment = async () => {
    if (!comment.trim() || !token || isSubmittingComment) return

    setIsSubmittingComment(true)
    
    try {
      const response = await fetch(`/api/girlfriend/comment/${token}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: comment.trim(),
          type: 'comment'
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to send comment')
      }

      setComment('')
      toast.success('Comment sent! 💕')
      
      // Send via WebSocket if connected
      if (socket && connected) {
        socket.emit('message', JSON.stringify({
          type: 'COMMENT',
          message: comment.trim()
        }))
      }
      
    } catch (err: any) {
      toast.error(err.message || 'Failed to send comment')
    } finally {
      setIsSubmittingComment(false)
    }
  }

  const getBadgeEmoji = (badgeType: string) => {
    const emojiMap: Record<string, string> = {
      STREAK_7: '🔥',
      STREAK_30: '🔥',
      PERFECT_WEEK: '⭐',
      MONTHLY_CHAMPION: '🏆',
      EARLY_BIRD: '🌅',
      NIGHT_OWL: '🌙',
      GYM_WARRIOR: '💪',
      CONSISTENCY_KING: '👑',
    }
    return emojiMap[badgeType] || '🎯'
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 via-white to-purple-50">
        <div className="text-center">
          <div className="spinner w-8 h-8 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading progress data...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 via-white to-purple-50">
        <div className="text-center max-w-md mx-auto p-6">
          <HeartIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Oops! Something went wrong
          </h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <p className="text-sm text-gray-500">
            Please check your sharing link or contact your boyfriend for a new one.
          </p>
        </div>
      </div>
    )
  }

  if (!progressData) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-pink-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <HeartIcon className="h-8 w-8 text-pink-500" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {progressData.studentName}'s GATE Journey 💕
                </h1>
                <p className="text-gray-600">
                  Hey {progressData.girlfriendName}! Here's how he's doing
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm ${
                connected ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
              }`}>
                <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-gray-400'}`} />
                <span>{connected ? 'Live Updates' : 'Offline'}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Stats */}
          <div className="lg:col-span-2 space-y-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-lg p-4 text-center shadow-sm border border-pink-100"
              >
                <FireIcon className="w-8 h-8 text-orange-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-900">
                  {progressData.stats.currentStreak}
                </div>
                <div className="text-sm text-gray-600">Day Streak</div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white rounded-lg p-4 text-center shadow-sm border border-pink-100"
              >
                <ClockIcon className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-900">
                  {Math.round(progressData.stats.totalMinutes / 60)}h
                </div>
                <div className="text-sm text-gray-600">Total Study</div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white rounded-lg p-4 text-center shadow-sm border border-pink-100"
              >
                <AcademicCapIcon className="w-8 h-8 text-green-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-900">
                  {progressData.stats.totalStudyBlocks}
                </div>
                <div className="text-sm text-gray-600">Study Blocks</div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-white rounded-lg p-4 text-center shadow-sm border border-pink-100"
              >
                <CalendarIcon className="w-8 h-8 text-purple-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-900">
                  {progressData.stats.totalSessions}
                </div>
                <div className="text-sm text-gray-600">Sessions</div>
              </motion.div>
            </div>

            {/* Recent Sessions */}
            {progressData.permissions.viewProgress && (
              <div className="bg-white rounded-lg shadow-sm border border-pink-100 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <ClockIcon className="w-5 h-5 mr-2 text-blue-500" />
                  Recent Study Sessions
                </h3>
                
                <div className="space-y-3">
                  {progressData.recentSessions.slice(0, 5).map((session, index) => (
                    <motion.div
                      key={session.date}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="text-sm font-medium text-gray-900">
                          {formatDate(session.date)}
                        </div>
                        <div className="flex items-center space-x-1">
                          {[...Array(session.studyBlocks)].map((_, i) => (
                            <div key={i} className="w-2 h-2 bg-blue-500 rounded-full" />
                          ))}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-gray-900">
                          {session.studyBlocks} blocks
                        </div>
                        <div className="text-xs text-gray-500">
                          {session.totalMinutes} min
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Real-time Updates */}
            {realtimeUpdates.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border border-green-100 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <BoltIcon className="w-5 h-5 mr-2 text-green-500" />
                  Live Updates
                </h3>
                
                <div className="space-y-3">
                  {realtimeUpdates.map((update, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="p-3 bg-green-50 rounded-lg border border-green-200"
                    >
                      <div className="text-sm text-green-800">
                        {update.type === 'ACHIEVEMENT_EARNED' && '🏆 New achievement earned!'}
                        {update.type === 'STUDY_SESSION_UPDATED' && '📚 Study session completed!'}
                        {update.type === 'STREAK_UPDATED' && '🔥 Streak milestone reached!'}
                      </div>
                      <div className="text-xs text-green-600 mt-1">
                        {new Date(update.timestamp).toLocaleTimeString()}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Send Encouragement */}
            {progressData.permissions.addComments && (
              <div className="bg-white rounded-lg shadow-sm border border-pink-100 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <ChatBubbleLeftIcon className="w-5 h-5 mr-2 text-pink-500" />
                  Send Encouragement
                </h3>
                
                <div className="space-y-3">
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Send him some motivation! 💪"
                    className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-pink-500 focus:border-pink-500"
                    rows={3}
                    maxLength={200}
                  />
                  
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">
                      {comment.length}/200
                    </span>
                    <button
                      onClick={submitComment}
                      disabled={!comment.trim() || isSubmittingComment}
                      className="px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                    >
                      {isSubmittingComment ? 'Sending...' : 'Send 💕'}
                    </button>
                  </div>
                </div>

                {/* Quick encouragement buttons */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {[
                    "You're doing great! 💪",
                    "Keep it up! 🔥",
                    "So proud of you! ❤️",
                    "You've got this! 🎯"
                  ].map((message) => (
                    <button
                      key={message}
                      onClick={() => setComment(message)}
                      className="px-3 py-1 text-xs bg-pink-100 text-pink-700 rounded-full hover:bg-pink-200 transition-colors"
                    >
                      {message}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Achievements */}
            {progressData.permissions.viewAchievements && progressData.achievements.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border border-pink-100 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <TrophyIcon className="w-5 h-5 mr-2 text-yellow-500" />
                  Recent Achievements
                </h3>
                
                <div className="space-y-3">
                  {progressData.achievements.slice(0, 3).map((achievement, index) => (
                    <motion.div
                      key={achievement.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-start space-x-3 p-3 bg-yellow-50 rounded-lg"
                    >
                      <span className="text-2xl">
                        {getBadgeEmoji(achievement.badgeType)}
                      </span>
                      <div className="flex-1">
                        <div className="text-sm font-medium text-gray-900">
                          {achievement.celebrationMessage}
                        </div>
                        <div className="text-xs text-gray-500">
                          {formatDate(achievement.earnedAt)}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Daily Wins */}
            <div className="bg-white rounded-lg shadow-sm border border-pink-100 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <HeartIcon className="w-5 h-5 mr-2 text-pink-500" />
                Recent Daily Wins
              </h3>
              
              <div className="space-y-3">
                {progressData.recentSessions
                  .filter(session => session.dailyWin)
                  .slice(0, 3)
                  .map((session, index) => (
                    <motion.div
                      key={session.date}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="p-3 bg-pink-50 rounded-lg"
                    >
                      <div className="text-sm text-pink-800 font-medium">
                        {session.dailyWin}
                      </div>
                      <div className="text-xs text-pink-600 mt-1">
                        {formatDate(session.date)}
                      </div>
                    </motion.div>
                  ))}
                
                {progressData.recentSessions.filter(s => s.dailyWin).length === 0 && (
                  <div className="text-center py-4 text-gray-500">
                    <HeartIcon className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                    <p className="text-sm">No daily wins yet</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}