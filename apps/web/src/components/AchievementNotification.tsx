'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  XMarkIcon,
  TrophyIcon,
  FireIcon,
  StarIcon,
  SunIcon,
  MoonIcon,
  HeartIcon,
  CrownIcon
} from '@heroicons/react/24/outline'

interface Achievement {
  id: string
  badgeType: string
  streakCount: number
  celebrationMessage: string
  earnedAt: string
}

interface AchievementNotificationProps {
  achievement: Achievement
  onClose: () => void
}

const badgeConfig = {
  STREAK_7: {
    icon: FireIcon,
    color: 'from-orange-400 to-red-500',
    bgColor: 'bg-orange-50',
    textColor: 'text-orange-800',
    title: '7-Day Streak!',
    emoji: '🔥'
  },
  STREAK_30: {
    icon: FireIcon,
    color: 'from-red-500 to-pink-600',
    bgColor: 'bg-red-50',
    textColor: 'text-red-800',
    title: '30-Day Streak!',
    emoji: '🔥'
  },
  PERFECT_WEEK: {
    icon: StarIcon,
    color: 'from-yellow-400 to-orange-500',
    bgColor: 'bg-yellow-50',
    textColor: 'text-yellow-800',
    title: 'Perfect Week!',
    emoji: '⭐'
  },
  MONTHLY_CHAMPION: {
    icon: TrophyIcon,
    color: 'from-yellow-500 to-yellow-600',
    bgColor: 'bg-yellow-50',
    textColor: 'text-yellow-800',
    title: 'Monthly Champion!',
    emoji: '🏆'
  },
  EARLY_BIRD: {
    icon: SunIcon,
    color: 'from-blue-400 to-cyan-500',
    bgColor: 'bg-blue-50',
    textColor: 'text-blue-800',
    title: 'Early Bird!',
    emoji: '🌅'
  },
  NIGHT_OWL: {
    icon: MoonIcon,
    color: 'from-indigo-500 to-purple-600',
    bgColor: 'bg-indigo-50',
    textColor: 'text-indigo-800',
    title: 'Night Owl!',
    emoji: '🌙'
  },
  GYM_WARRIOR: {
    icon: HeartIcon,
    color: 'from-green-400 to-emerald-500',
    bgColor: 'bg-green-50',
    textColor: 'text-green-800',
    title: 'Gym Warrior!',
    emoji: '💪'
  },
  CONSISTENCY_KING: {
    icon: CrownIcon,
    color: 'from-purple-500 to-indigo-600',
    bgColor: 'bg-purple-50',
    textColor: 'text-purple-800',
    title: 'Consistency King!',
    emoji: '👑'
  }
}

export function AchievementNotification({ achievement, onClose }: AchievementNotificationProps) {
  const [isVisible, setIsVisible] = useState(true)
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number }>>([])

  const config = badgeConfig[achievement.badgeType as keyof typeof badgeConfig] || badgeConfig.STREAK_7
  const IconComponent = config.icon

  useEffect(() => {
    // Create celebration particles
    const newParticles = Array.from({ length: 20 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
    }))
    setParticles(newParticles)

    // Auto-close after 5 seconds
    const timer = setTimeout(() => {
      handleClose()
    }, 5000)

    return () => clearTimeout(timer)
  }, [])

  const handleClose = () => {
    setIsVisible(false)
    setTimeout(onClose, 300) // Wait for exit animation
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50"
          onClick={handleClose}
        >
          <motion.div
            initial={{ scale: 0.5, opacity: 0, rotateY: -180 }}
            animate={{ scale: 1, opacity: 1, rotateY: 0 }}
            exit={{ scale: 0.5, opacity: 0, rotateY: 180 }}
            transition={{ 
              type: "spring", 
              stiffness: 300, 
              damping: 20,
              duration: 0.6 
            }}
            className="relative max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Celebration Particles */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
              {particles.map((particle) => (
                <motion.div
                  key={particle.id}
                  initial={{ 
                    x: `${particle.x}%`, 
                    y: `${particle.y}%`,
                    scale: 0,
                    opacity: 0
                  }}
                  animate={{ 
                    y: [null, '-100%'],
                    scale: [0, 1, 0],
                    opacity: [0, 1, 0],
                    rotate: [0, 360]
                  }}
                  transition={{ 
                    duration: 2,
                    delay: particle.id * 0.1,
                    ease: "easeOut"
                  }}
                  className="absolute w-2 h-2 bg-yellow-400 rounded-full"
                />
              ))}
            </div>

            {/* Main Card */}
            <div className={`relative ${config.bgColor} border-2 border-white rounded-2xl shadow-2xl overflow-hidden`}>
              {/* Background Gradient */}
              <div className={`absolute inset-0 bg-gradient-to-br ${config.color} opacity-10`} />
              
              {/* Close Button */}
              <button
                onClick={handleClose}
                className="absolute top-4 right-4 z-10 p-1 rounded-full bg-white bg-opacity-80 hover:bg-opacity-100 transition-all"
              >
                <XMarkIcon className="h-5 w-5 text-gray-600" />
              </button>

              {/* Content */}
              <div className="relative p-8 text-center">
                {/* Achievement Icon */}
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ 
                    type: "spring", 
                    stiffness: 200, 
                    damping: 15,
                    delay: 0.2 
                  }}
                  className="mb-6"
                >
                  <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br ${config.color} shadow-lg`}>
                    <IconComponent className="h-10 w-10 text-white" />
                  </div>
                </motion.div>

                {/* Achievement Title */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="mb-4"
                >
                  <div className="text-4xl mb-2">{config.emoji}</div>
                  <h2 className={`text-2xl font-bold ${config.textColor} mb-2`}>
                    {config.title}
                  </h2>
                  {achievement.streakCount > 0 && (
                    <div className={`text-lg font-semibold ${config.textColor} opacity-80`}>
                      {achievement.streakCount} days strong!
                    </div>
                  )}
                </motion.div>

                {/* Achievement Message */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                  className="mb-6"
                >
                  <p className="text-gray-700 text-lg leading-relaxed">
                    {achievement.celebrationMessage}
                  </p>
                </motion.div>

                {/* Action Buttons */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 }}
                  className="flex flex-col sm:flex-row gap-3 justify-center"
                >
                  <button
                    onClick={handleClose}
                    className={`btn bg-gradient-to-r ${config.color} text-white border-0 px-6 py-2 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all`}
                  >
                    Awesome! 🎉
                  </button>
                  <button
                    onClick={() => {
                      // Share achievement (could integrate with social media)
                      if (navigator.share) {
                        navigator.share({
                          title: 'GATE Tracker Achievement',
                          text: `I just earned the "${config.title}" badge! ${achievement.celebrationMessage}`,
                          url: window.location.origin
                        })
                      } else {
                        // Fallback: copy to clipboard
                        navigator.clipboard.writeText(
                          `I just earned the "${config.title}" badge on GATE Tracker! ${achievement.celebrationMessage}`
                        )
                        // Could show a toast here
                      }
                    }}
                    className="btn btn-outline px-6 py-2"
                  >
                    Share 📱
                  </button>
                </motion.div>

                {/* Progress Indicator */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1 }}
                  className="mt-6 pt-4 border-t border-gray-200"
                >
                  <div className="text-xs text-gray-500">
                    Earned on {new Date(achievement.earnedAt).toLocaleDateString()}
                  </div>
                </motion.div>
              </div>

              {/* Shine Effect */}
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '100%' }}
                transition={{ 
                  duration: 1.5, 
                  delay: 0.5,
                  ease: "easeInOut"
                }}
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-20 transform skew-x-12"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}