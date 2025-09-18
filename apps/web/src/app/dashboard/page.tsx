'use client'

import { useEffect, useState } from 'react'
import { useAuth, useWebSocket } from '../providers'
import { motion } from 'framer-motion'
import { 
  ChartBarIcon, 
  CalendarIcon, 
  ClockIcon, 
  TrophyIcon,
  FireIcon,
  HeartIcon,
  BookOpenIcon,
  CodeBracketIcon,
  CpuChipIcon,
  BeakerIcon
} from '@heroicons/react/24/outline'
import { StudyTimer } from '@/components/StudyTimer'
import { AchievementNotification } from '@/components/AchievementNotification'
import Link from 'next/link'
import toast from 'react-hot-toast'

interface DashboardStats {
  totalSessions: number
  totalStudyBlocks: number
  totalMinutes: number
  currentStreak: number
  averageSessionLength: number
  energyAnalysis: {
    morningGym: number
    eveningGym: number
    noGym: number
    recommendation: string
  }
  recentSessions: any[]
}

interface TodaySession {
  id?: string
  date: string
  gateTopic?: string
  dsaProblems: number
  mlConcept?: string
  javaTask?: string
  gymTiming: 'NONE' | 'MORNING' | 'EVENING'
  energyBefore?: number
  energyAfter?: number
  dailyWin?: string
  studyBlocks: number
  totalMinutes: number
}

export default function DashboardPage() {
  const { user, token } = useAuth()
  const { notifications, clearNotifications } = useWebSocket()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [todaySession, setTodaySession] = useState<TodaySession | null>(null)
  const [dueReviews, setDueReviews] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showAchievement, setShowAchievement] = useState<any>(null)

  const today = new Date().toISOString().split('T')[0]

  useEffect(() => {
    if (token) {
      fetchDashboardData()
    }
  }, [token])

  useEffect(() => {
    // Show achievement notifications
    const achievementNotification = notifications.find(n => n.type === 'ACHIEVEMENT_EARNED')
    if (achievementNotification) {
      setShowAchievement(achievementNotification.data)
      setTimeout(() => setShowAchievement(null), 5000)
    }
  }, [notifications])

  const fetchDashboardData = async () => {
    try {
      const [statsRes, sessionRes, reviewsRes] = await Promise.all([
        fetch('/api/study/stats', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`/api/study/session/${today}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('/api/spaced-repetition/due', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ])

      if (statsRes.ok) {
        const statsData = await statsRes.json()
        setStats(statsData.data)
      }

      if (sessionRes.ok) {
        const sessionData = await sessionRes.json()
        setTodaySession(sessionData.data)
      } else {
        // No session for today, create empty one
        setTodaySession({
          date: today,
          dsaProblems: 0,
          gymTiming: 'NONE',
          studyBlocks: 0,
          totalMinutes: 0,
        })
      }

      if (reviewsRes.ok) {
        const reviewsData = await reviewsRes.json()
        setDueReviews(reviewsData.data.all || [])
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const updateTodaySession = async (updates: Partial<TodaySession>) => {
    const updatedSession = { ...todaySession, ...updates }
    setTodaySession(updatedSession)

    try {
      const response = await fetch('/api/study/session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updatedSession)
      })

      if (response.ok) {
        toast.success('Session updated!')
        // Refresh stats
        fetchDashboardData()
      }
    } catch (error) {
      console.error('Failed to update session:', error)
      toast.error('Failed to update session')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner w-8 h-8"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Achievement Notification */}
      {showAchievement && (
        <AchievementNotification
          achievement={showAchievement}
          onClose={() => setShowAchievement(null)}
        />
      )}

      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Welcome back, {user?.name}! 👋
              </h1>
              <p className="text-gray-600">
                {stats?.currentStreak ? `${stats.currentStreak} day streak! ` : ''}
                Let's make today count for GATE CSE 2026
              </p>
            </div>
            <div className="flex items-center space-x-4">
              {stats?.currentStreak && stats.currentStreak > 0 && (
                <div className="flex items-center space-x-1 bg-orange-100 text-orange-800 px-3 py-1 rounded-full">
                  <FireIcon className="h-4 w-4" />
                  <span className="font-semibold">{stats.currentStreak}</span>
                </div>
              )}
              <Link href="/girlfriend/share" className="btn-outline">
                <HeartIcon className="h-4 w-4 mr-2" />
                Share Progress
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Today's Study */}
          <div className="lg:col-span-2 space-y-6">
            {/* Study Timer */}
            <div className="card">
              <h2 className="text-xl font-semibold mb-4">Today's Study Session</h2>
              <StudyTimer
                onSessionComplete={(minutes) => {
                  updateTodaySession({
                    studyBlocks: (todaySession?.studyBlocks || 0) + 1,
                    totalMinutes: (todaySession?.totalMinutes || 0) + minutes
                  })
                }}
              />
            </div>

            {/* Subject Progress */}
            <div className="card">
              <h2 className="text-xl font-semibold mb-4">Today's Progress</h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div>
                    <label className="label">GATE Theory Topic</label>
                    <input
                      type="text"
                      className="input"
                      placeholder="e.g., Operating Systems"
                      value={todaySession?.gateTopic || ''}
                      onChange={(e) => updateTodaySession({ gateTopic: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label">ML Concept</label>
                    <input
                      type="text"
                      className="input"
                      placeholder="e.g., Linear Regression"
                      value={todaySession?.mlConcept || ''}
                      onChange={(e) => updateTodaySession({ mlConcept: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="label">DSA Problems Solved</label>
                    <input
                      type="number"
                      className="input"
                      min="0"
                      value={todaySession?.dsaProblems || 0}
                      onChange={(e) => updateTodaySession({ dsaProblems: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label className="label">Java Backend Task</label>
                    <input
                      type="text"
                      className="input"
                      placeholder="e.g., Spring Boot API"
                      value={todaySession?.javaTask || ''}
                      onChange={(e) => updateTodaySession({ javaTask: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Gym Timing & Energy */}
              <div className="mt-4 grid grid-cols-3 gap-4">
                <div>
                  <label className="label">Gym Timing</label>
                  <select
                    className="input"
                    value={todaySession?.gymTiming || 'NONE'}
                    onChange={(e) => updateTodaySession({ gymTiming: e.target.value as any })}
                  >
                    <option value="NONE">No Gym</option>
                    <option value="MORNING">Morning</option>
                    <option value="EVENING">Evening</option>
                  </select>
                </div>
                <div>
                  <label className="label">Energy Before (1-10)</label>
                  <input
                    type="number"
                    className="input"
                    min="1"
                    max="10"
                    value={todaySession?.energyBefore || ''}
                    onChange={(e) => updateTodaySession({ energyBefore: parseInt(e.target.value) || undefined })}
                  />
                </div>
                <div>
                  <label className="label">Energy After (1-10)</label>
                  <input
                    type="number"
                    className="input"
                    min="1"
                    max="10"
                    value={todaySession?.energyAfter || ''}
                    onChange={(e) => updateTodaySession({ energyAfter: parseInt(e.target.value) || undefined })}
                  />
                </div>
              </div>

              {/* Daily Win */}
              <div className="mt-4">
                <label className="label">Today's Win 🎉</label>
                <input
                  type="text"
                  className="input"
                  placeholder="What did you accomplish today?"
                  value={todaySession?.dailyWin || ''}
                  onChange={(e) => updateTodaySession({ dailyWin: e.target.value })}
                />
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="card text-center">
                <ClockIcon className="h-8 w-8 text-primary-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-900">
                  {todaySession?.studyBlocks || 0}
                </div>
                <div className="text-sm text-gray-600">Study Blocks</div>
              </div>
              <div className="card text-center">
                <ChartBarIcon className="h-8 w-8 text-success-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-900">
                  {Math.floor((todaySession?.totalMinutes || 0) / 60)}h {(todaySession?.totalMinutes || 0) % 60}m
                </div>
                <div className="text-sm text-gray-600">Total Time</div>
              </div>
              <div className="card text-center">
                <CodeBracketIcon className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-900">
                  {todaySession?.dsaProblems || 0}
                </div>
                <div className="text-sm text-gray-600">DSA Problems</div>
              </div>
              <div className="card text-center">
                <FireIcon className="h-8 w-8 text-orange-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-900">
                  {stats?.currentStreak || 0}
                </div>
                <div className="text-sm text-gray-600">Day Streak</div>
              </div>
            </div>

            {/* PDF Generator */}
            <div className="card">
              <h2 className="text-xl font-semibold mb-4">Generate Study Calendar</h2>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-blue-800 text-sm mb-3">
                  📄 Generate beautiful A2/A3 study calendars with your progress, achievements, and daily wins!
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <select className="input">
                    <option>Current Month</option>
                    <option>Next Month</option>
                    <option>Previous Month</option>
                  </select>
                  <select className="input">
                    <option value="A2">A2 Size (Large)</option>
                    <option value="A3">A3 Size (Medium)</option>
                  </select>
                  <button className="btn-primary">
                    Generate PDF
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-6">
            {/* Due Reviews */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Due Reviews</h3>
                <Link href="/dashboard/reviews" className="text-primary-600 hover:text-primary-700 text-sm">
                  View All
                </Link>
              </div>
              {dueReviews.length > 0 ? (
                <div className="space-y-2">
                  {dueReviews.slice(0, 5).map((review) => (
                    <div key={review.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <div>
                        <div className="font-medium text-sm">{review.topic}</div>
                        <div className="text-xs text-gray-600">{review.subjectType}</div>
                      </div>
                      <div className="text-xs text-orange-600">
                        {new Date(review.nextReview) < new Date() ? 'Overdue' : 'Due'}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-600 text-sm">No reviews due today! 🎉</p>
              )}
            </div>

            {/* Energy Recommendation */}
            {stats?.energyAnalysis && (
              <div className="card">
                <h3 className="text-lg font-semibold mb-2">Energy Insights</h3>
                <p className="text-sm text-gray-600 mb-3">
                  {stats.energyAnalysis.recommendation}
                </p>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Morning Gym</span>
                    <span className="font-medium">{stats.energyAnalysis.morningGym.toFixed(1)}/10</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Evening Gym</span>
                    <span className="font-medium">{stats.energyAnalysis.eveningGym.toFixed(1)}/10</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>No Gym</span>
                    <span className="font-medium">{stats.energyAnalysis.noGym.toFixed(1)}/10</span>
                  </div>
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <Link href="/dashboard/calendar" className="btn-outline w-full justify-start">
                  <CalendarIcon className="h-4 w-4 mr-2" />
                  View Calendar
                </Link>
                <Link href="/dashboard/achievements" className="btn-outline w-full justify-start">
                  <TrophyIcon className="h-4 w-4 mr-2" />
                  Achievements
                </Link>
                <Link href="/dashboard/reviews" className="btn-outline w-full justify-start">
                  <BookOpenIcon className="h-4 w-4 mr-2" />
                  Spaced Reviews
                </Link>
              </div>
            </div>

            {/* Recent Notifications */}
            {notifications.length > 0 && (
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Notifications</h3>
                  <button
                    onClick={clearNotifications}
                    className="text-gray-400 hover:text-gray-600 text-sm"
                  >
                    Clear
                  </button>
                </div>
                <div className="space-y-2">
                  {notifications.slice(0, 3).map((notification, index) => (
                    <div key={index} className="p-2 bg-blue-50 rounded text-sm">
                      <div className="font-medium">{notification.type}</div>
                      <div className="text-gray-600">{notification.data?.message || 'New notification'}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}