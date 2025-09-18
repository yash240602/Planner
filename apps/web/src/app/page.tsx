'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from './providers'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { 
  AcademicCapIcon, 
  ChartBarIcon, 
  CalendarIcon, 
  HeartIcon,
  ClockIcon,
  TrophyIcon 
} from '@heroicons/react/24/outline'

export default function HomePage() {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && user) {
      router.push('/dashboard')
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner w-8 h-8"></div>
      </div>
    )
  }

  if (user) {
    return null // Will redirect to dashboard
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-success-50">
      {/* Header */}
      <header className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <nav className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AcademicCapIcon className="h-8 w-8 text-primary-600" />
              <span className="text-xl font-bold text-gradient">GATE Tracker</span>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/auth/login" className="btn-outline">
                Login
              </Link>
              <Link href="/auth/register" className="btn-primary">
                Get Started
              </Link>
            </div>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-4xl sm:text-6xl font-bold text-gray-900 mb-6">
              Master{' '}
              <span className="text-gradient">GATE CSE 2026</span>
              {' '}with Smart Study Tracking
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Track your preparation with spaced repetition, achievement system, 
              printable wall calendars, and real-time progress sharing with your loved ones.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/auth/register" className="btn-primary text-lg px-8 py-3">
                Start Your Journey
              </Link>
              <Link href="/girlfriend" className="btn-outline text-lg px-8 py-3">
                Girlfriend Dashboard
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Everything You Need for GATE Success
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Built specifically for GATE CSE 2026 aspirants with features that actually help you study better.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="card hover:shadow-lg transition-shadow duration-300"
              >
                <div className="flex items-center mb-4">
                  <feature.icon className="h-8 w-8 text-primary-600 mr-3" />
                  <h3 className="text-xl font-semibold text-gray-900">
                    {feature.title}
                  </h3>
                </div>
                <p className="text-gray-600 mb-4">{feature.description}</p>
                <ul className="space-y-2">
                  {feature.points.map((point, i) => (
                    <li key={i} className="flex items-start">
                      <span className="text-success-500 mr-2">✓</span>
                      <span className="text-sm text-gray-600">{point}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary-600">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-3xl font-bold text-white mb-4">
              Ready to Ace GATE CSE 2026?
            </h2>
            <p className="text-xl text-primary-100 mb-8">
              Join thousands of students who are already using GATE Tracker to optimize their preparation.
            </p>
            <Link href="/auth/register" className="btn bg-white text-primary-600 hover:bg-gray-50 text-lg px-8 py-3">
              Start Free Today
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-2 mb-4">
              <AcademicCapIcon className="h-6 w-6" />
              <span className="text-lg font-semibold">GATE Tracker</span>
            </div>
            <p className="text-gray-400 mb-4">
              Built with ❤️ for GATE CSE 2026 aspirants
            </p>
            <p className="text-sm text-gray-500">
              © 2025 GATE Tracker. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

const features = [
  {
    title: 'Flexible Study Tracking',
    icon: ClockIcon,
    description: 'Track your study sessions with 45-minute blocks across all GATE subjects.',
    points: [
      '45min focus blocks with 10min breaks',
      'Track GATE Theory, DSA, ML, and Java',
      'Energy correlation with gym timing',
      'Daily wins and achievements'
    ]
  },
  {
    title: 'Spaced Repetition System',
    icon: ChartBarIcon,
    description: 'Master topics with scientifically-proven spaced repetition intervals.',
    points: [
      '1→3→7→14→28 day review cycles',
      'Accuracy-based interval adjustment',
      'Automatic review scheduling',
      'Mastery level tracking'
    ]
  },
  {
    title: 'Printable Wall Calendars',
    icon: CalendarIcon,
    description: 'Generate A2/A3 calendars optimized for Indian print shops.',
    points: [
      'Large handwriting boxes',
      'Achievement stickers',
      'Daily win spaces',
      'CMYK print-ready format'
    ]
  },
  {
    title: 'Girlfriend Motivation',
    icon: HeartIcon,
    description: 'Share your progress securely with your girlfriend for extra motivation.',
    points: [
      'Real-time progress updates',
      'Secure sharing tokens',
      'Comment and reaction system',
      'Weekly progress reports'
    ]
  },
  {
    title: 'Achievement System',
    icon: TrophyIcon,
    description: 'Stay motivated with streaks, badges, and milestone celebrations.',
    points: [
      'Study streak tracking',
      'Perfect week badges',
      'Consistency rewards',
      'Visual progress celebration'
    ]
  },
  {
    title: 'PWA Support',
    icon: AcademicCapIcon,
    description: 'Install as an app with offline study timer capability.',
    points: [
      'Offline study timer',
      'Push notifications',
      'Mobile-first design',
      'Fast loading times'
    ]
  }
]