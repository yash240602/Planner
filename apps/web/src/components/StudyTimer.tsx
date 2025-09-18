'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  PlayIcon, 
  PauseIcon, 
  StopIcon, 
  ClockIcon,
  CheckCircleIcon 
} from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

interface StudyTimerProps {
  onSessionComplete: (minutes: number) => void
}

type TimerState = 'idle' | 'running' | 'paused' | 'break'

export function StudyTimer({ onSessionComplete }: StudyTimerProps) {
  const [state, setState] = useState<TimerState>('idle')
  const [timeLeft, setTimeLeft] = useState(45 * 60) // 45 minutes in seconds
  const [isBreak, setIsBreak] = useState(false)
  const [completedBlocks, setCompletedBlocks] = useState(0)
  const [totalStudyTime, setTotalStudyTime] = useState(0)
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const startTimeRef = useRef<number | null>(null)

  const STUDY_DURATION = 45 * 60 // 45 minutes
  const BREAK_DURATION = 10 * 60 // 10 minutes

  useEffect(() => {
    if (state === 'running') {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleTimerComplete()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [state])

  const handleTimerComplete = () => {
    setState('idle')
    
    if (isBreak) {
      // Break completed
      setIsBreak(false)
      setTimeLeft(STUDY_DURATION)
      toast.success('Break over! Ready for another study block? 💪')
    } else {
      // Study block completed
      const newCompletedBlocks = completedBlocks + 1
      setCompletedBlocks(newCompletedBlocks)
      setTotalStudyTime(prev => prev + 45)
      
      // Notify parent component
      onSessionComplete(45)
      
      // Show celebration
      toast.success('🎉 Study block completed! Great job!')
      
      // Auto-start break
      setIsBreak(true)
      setTimeLeft(BREAK_DURATION)
      setState('running')
      toast('Break time! Stretch, hydrate, and relax 😌', {
        icon: '☕',
        duration: 3000,
      })
    }
  }

  const startTimer = () => {
    setState('running')
    startTimeRef.current = Date.now()
    
    if (isBreak) {
      toast('Break started! Take it easy 😊', { icon: '☕' })
    } else {
      toast('Study session started! Focus time 🎯', { icon: '📚' })
    }
  }

  const pauseTimer = () => {
    setState('paused')
    toast('Timer paused', { icon: '⏸️' })
  }

  const resumeTimer = () => {
    setState('running')
    toast('Timer resumed', { icon: '▶️' })
  }

  const stopTimer = () => {
    setState('idle')
    
    if (!isBreak && startTimeRef.current) {
      // Calculate partial study time
      const elapsedSeconds = Math.floor((Date.now() - startTimeRef.current) / 1000)
      const elapsedMinutes = Math.floor(elapsedSeconds / 60)
      
      if (elapsedMinutes >= 5) { // Only count if studied for at least 5 minutes
        setTotalStudyTime(prev => prev + elapsedMinutes)
        onSessionComplete(elapsedMinutes)
        toast.success(`Partial session saved: ${elapsedMinutes} minutes`)
      }
    }
    
    setTimeLeft(isBreak ? BREAK_DURATION : STUDY_DURATION)
    setIsBreak(false)
    startTimeRef.current = null
    toast('Timer stopped', { icon: '⏹️' })
  }

  const skipBreak = () => {
    setState('idle')
    setIsBreak(false)
    setTimeLeft(STUDY_DURATION)
    toast('Break skipped! Ready for next study block', { icon: '⏭️' })
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const getProgress = () => {
    const totalDuration = isBreak ? BREAK_DURATION : STUDY_DURATION
    return ((totalDuration - timeLeft) / totalDuration) * 100
  }

  return (
    <div className="space-y-6">
      {/* Timer Display */}
      <div className="text-center">
        <motion.div
          className={`relative inline-flex items-center justify-center w-48 h-48 rounded-full border-8 ${
            isBreak 
              ? 'border-green-200 bg-green-50' 
              : 'border-primary-200 bg-primary-50'
          }`}
          animate={{ 
            scale: state === 'running' ? [1, 1.02, 1] : 1,
          }}
          transition={{ 
            duration: 2, 
            repeat: state === 'running' ? Infinity : 0,
            ease: "easeInOut"
          }}
        >
          {/* Progress Ring */}
          <svg className="absolute inset-0 w-full h-full transform -rotate-90">
            <circle
              cx="50%"
              cy="50%"
              r="88"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              className={isBreak ? 'text-green-200' : 'text-primary-200'}
            />
            <circle
              cx="50%"
              cy="50%"
              r="88"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              className={isBreak ? 'text-green-500' : 'text-primary-500'}
              strokeDasharray={`${2 * Math.PI * 88}`}
              strokeDashoffset={`${2 * Math.PI * 88 * (1 - getProgress() / 100)}`}
              style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
            />
          </svg>
          
          {/* Timer Content */}
          <div className="text-center z-10">
            <div className={`text-4xl font-bold ${isBreak ? 'text-green-700' : 'text-primary-700'}`}>
              {formatTime(timeLeft)}
            </div>
            <div className={`text-sm font-medium ${isBreak ? 'text-green-600' : 'text-primary-600'}`}>
              {isBreak ? 'Break Time' : 'Study Time'}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Controls */}
      <div className="flex justify-center space-x-4">
        <AnimatePresence mode="wait">
          {state === 'idle' && (
            <motion.button
              key="start"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={startTimer}
              className={`btn ${isBreak ? 'btn-success' : 'btn-primary'} px-8 py-3`}
            >
              <PlayIcon className="h-5 w-5 mr-2" />
              {isBreak ? 'Start Break' : 'Start Study'}
            </motion.button>
          )}
          
          {state === 'running' && (
            <motion.div
              key="running"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="flex space-x-3"
            >
              <button
                onClick={pauseTimer}
                className="btn btn-secondary px-6 py-3"
              >
                <PauseIcon className="h-5 w-5 mr-2" />
                Pause
              </button>
              <button
                onClick={stopTimer}
                className="btn bg-red-600 text-white hover:bg-red-700 px-6 py-3"
              >
                <StopIcon className="h-5 w-5 mr-2" />
                Stop
              </button>
            </motion.div>
          )}
          
          {state === 'paused' && (
            <motion.div
              key="paused"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="flex space-x-3"
            >
              <button
                onClick={resumeTimer}
                className={`btn ${isBreak ? 'btn-success' : 'btn-primary'} px-6 py-3`}
              >
                <PlayIcon className="h-5 w-5 mr-2" />
                Resume
              </button>
              <button
                onClick={stopTimer}
                className="btn bg-red-600 text-white hover:bg-red-700 px-6 py-3"
              >
                <StopIcon className="h-5 w-5 mr-2" />
                Stop
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Skip Break Button */}
      {isBreak && (
        <div className="text-center">
          <button
            onClick={skipBreak}
            className="text-sm text-gray-600 hover:text-gray-800 underline"
          >
            Skip break and continue studying
          </button>
        </div>
      )}

      {/* Session Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="text-center p-4 bg-gray-50 rounded-lg">
          <div className="text-2xl font-bold text-gray-900">{completedBlocks}</div>
          <div className="text-sm text-gray-600">Blocks Completed</div>
        </div>
        <div className="text-center p-4 bg-gray-50 rounded-lg">
          <div className="text-2xl font-bold text-gray-900">
            {Math.floor(totalStudyTime / 60)}h {totalStudyTime % 60}m
          </div>
          <div className="text-sm text-gray-600">Total Study Time</div>
        </div>
      </div>

      {/* Tips */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start">
          <ClockIcon className="h-5 w-5 text-blue-600 mt-0.5 mr-2 flex-shrink-0" />
          <div className="text-sm text-blue-800">
            <div className="font-medium mb-1">Study Timer Tips:</div>
            <ul className="space-y-1 text-xs">
              <li>• Focus completely during study blocks - no distractions!</li>
              <li>• Use breaks to stretch, hydrate, or take a short walk</li>
              <li>• Minimum 5 minutes to count as a valid study session</li>
              <li>• Track your energy levels before and after for insights</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}