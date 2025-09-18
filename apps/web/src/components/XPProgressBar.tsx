'use client'

import { motion } from 'framer-motion'
import { BoltIcon } from '@heroicons/react/24/outline'

interface XPProgressBarProps {
  currentXP: number
  currentLevel: number
  nextLevel: number
  xpToNextLevel: number
  progressPercent: number
  className?: string
}

export default function XPProgressBar({
  currentXP,
  currentLevel,
  nextLevel,
  xpToNextLevel,
  progressPercent,
  className = ''
}: XPProgressBarProps) {
  return (
    <div className={`bg-white rounded-lg p-4 border border-gray-200 ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          <BoltIcon className="w-5 h-5 text-yellow-500" />
          <span className="font-semibold text-gray-900">
            Level {currentLevel}
          </span>
        </div>
        <div className="text-sm text-gray-600">
          {currentXP.toLocaleString()} XP
        </div>
      </div>

      <div className="relative">
        <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="bg-gradient-to-r from-blue-500 to-purple-600 h-3 rounded-full relative overflow-hidden"
          >
            {/* Animated shine effect */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '100%' }}
              transition={{
                duration: 2,
                repeat: Infinity,
                repeatDelay: 3,
                ease: "easeInOut"
              }}
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
            />
          </motion.div>
        </div>

        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>Level {currentLevel}</span>
          <span>{xpToNextLevel} XP to Level {nextLevel}</span>
        </div>
      </div>

      {/* Progress percentage */}
      <div className="text-center mt-2">
        <span className="text-sm font-medium text-gray-700">
          {Math.round(progressPercent)}% to next level
        </span>
      </div>
    </div>
  )
}