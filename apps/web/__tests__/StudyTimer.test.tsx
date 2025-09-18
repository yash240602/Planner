import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { StudyTimer } from '../src/components/StudyTimer'

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
  },
  AnimatePresence: ({ children }: any) => children,
}))

// Mock react-hot-toast
vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
  toast: vi.fn(),
}))

// Mock Heroicons
vi.mock('@heroicons/react/24/outline', () => ({
  PlayIcon: () => <div data-testid="play-icon">Play</div>,
  PauseIcon: () => <div data-testid="pause-icon">Pause</div>,
  StopIcon: () => <div data-testid="stop-icon">Stop</div>,
  ClockIcon: () => <div data-testid="clock-icon">Clock</div>,
  CheckCircleIcon: () => <div data-testid="check-icon">Check</div>,
}))

describe('StudyTimer', () => {
  const mockOnSessionComplete = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders initial state correctly', () => {
    render(<StudyTimer onSessionComplete={mockOnSessionComplete} />)
    
    expect(screen.getByText('45:00')).toBeInTheDocument()
    expect(screen.getByText('Study Time')).toBeInTheDocument()
    expect(screen.getByText('Start Study')).toBeInTheDocument()
    expect(screen.getByText('0')).toBeInTheDocument() // Blocks completed
    expect(screen.getByText('0h 0m')).toBeInTheDocument() // Total study time
  })

  it('starts timer when start button is clicked', () => {
    render(<StudyTimer onSessionComplete={mockOnSessionComplete} />)
    
    const startButton = screen.getByText('Start Study')
    fireEvent.click(startButton)
    
    expect(screen.getByText('Pause')).toBeInTheDocument()
    expect(screen.getByText('Stop')).toBeInTheDocument()
  })

  it('pauses and resumes timer correctly', () => {
    render(<StudyTimer onSessionComplete={mockOnSessionComplete} />)
    
    // Start timer
    const startButton = screen.getByText('Start Study')
    fireEvent.click(startButton)
    
    // Pause timer
    const pauseButton = screen.getByText('Pause')
    fireEvent.click(pauseButton)
    
    expect(screen.getByText('Resume')).toBeInTheDocument()
    expect(screen.getByText('Stop')).toBeInTheDocument()
    
    // Resume timer
    const resumeButton = screen.getByText('Resume')
    fireEvent.click(resumeButton)
    
    expect(screen.getByText('Pause')).toBeInTheDocument()
  })

  it('stops timer and resets state', () => {
    render(<StudyTimer onSessionComplete={mockOnSessionComplete} />)
    
    // Start timer
    const startButton = screen.getByText('Start Study')
    fireEvent.click(startButton)
    
    // Stop timer
    const stopButton = screen.getByText('Stop')
    fireEvent.click(stopButton)
    
    expect(screen.getByText('Start Study')).toBeInTheDocument()
    expect(screen.getByText('45:00')).toBeInTheDocument()
  })

  it('counts down timer correctly', async () => {
    render(<StudyTimer onSessionComplete={mockOnSessionComplete} />)
    
    // Start timer
    const startButton = screen.getByText('Start Study')
    fireEvent.click(startButton)
    
    // Advance timer by 1 second
    vi.advanceTimersByTime(1000)
    
    await waitFor(() => {
      expect(screen.getByText('44:59')).toBeInTheDocument()
    })
    
    // Advance timer by 59 more seconds (1 minute total)
    vi.advanceTimersByTime(59000)
    
    await waitFor(() => {
      expect(screen.getByText('44:00')).toBeInTheDocument()
    })
  })

  it('completes study session and starts break', async () => {
    render(<StudyTimer onSessionComplete={mockOnSessionComplete} />)
    
    // Start timer
    const startButton = screen.getByText('Start Study')
    fireEvent.click(startButton)
    
    // Fast forward to completion (45 minutes)
    vi.advanceTimersByTime(45 * 60 * 1000)
    
    await waitFor(() => {
      expect(screen.getByText('Break Time')).toBeInTheDocument()
      expect(screen.getByText('10:00')).toBeInTheDocument()
      expect(mockOnSessionComplete).toHaveBeenCalledWith(45)
    })
    
    // Check that completed blocks increased
    expect(screen.getByText('1')).toBeInTheDocument() // Blocks completed
  })

  it('allows skipping break', async () => {
    render(<StudyTimer onSessionComplete={mockOnSessionComplete} />)
    
    // Start timer and complete study session
    const startButton = screen.getByText('Start Study')
    fireEvent.click(startButton)
    vi.advanceTimersByTime(45 * 60 * 1000)
    
    await waitFor(() => {
      expect(screen.getByText('Break Time')).toBeInTheDocument()
    })
    
    // Skip break
    const skipButton = screen.getByText('Skip break and continue studying')
    fireEvent.click(skipButton)
    
    expect(screen.getByText('Study Time')).toBeInTheDocument()
    expect(screen.getByText('45:00')).toBeInTheDocument()
    expect(screen.getByText('Start Study')).toBeInTheDocument()
  })

  it('tracks total study time correctly', async () => {
    render(<StudyTimer onSessionComplete={mockOnSessionComplete} />)
    
    // Complete one study session
    const startButton = screen.getByText('Start Study')
    fireEvent.click(startButton)
    vi.advanceTimersByTime(45 * 60 * 1000)
    
    await waitFor(() => {
      expect(screen.getByText('0h 45m')).toBeInTheDocument() // Total study time
    })
    
    // Skip break and complete another session
    const skipButton = screen.getByText('Skip break and continue studying')
    fireEvent.click(skipButton)
    
    const startButton2 = screen.getByText('Start Study')
    fireEvent.click(startButton2)
    vi.advanceTimersByTime(45 * 60 * 1000)
    
    await waitFor(() => {
      expect(screen.getByText('1h 30m')).toBeInTheDocument() // Total study time
      expect(screen.getByText('2')).toBeInTheDocument() // Blocks completed
    })
  })

  it('saves partial session when stopped early', async () => {
    render(<StudyTimer onSessionComplete={mockOnSessionComplete} />)
    
    // Start timer
    const startButton = screen.getByText('Start Study')
    fireEvent.click(startButton)
    
    // Study for 10 minutes then stop
    vi.advanceTimersByTime(10 * 60 * 1000)
    
    const stopButton = screen.getByText('Stop')
    fireEvent.click(stopButton)
    
    // Should save partial session (minimum 5 minutes)
    expect(mockOnSessionComplete).toHaveBeenCalledWith(10)
  })

  it('does not save session if stopped too early', async () => {
    render(<StudyTimer onSessionComplete={mockOnSessionComplete} />)
    
    // Start timer
    const startButton = screen.getByText('Start Study')
    fireEvent.click(startButton)
    
    // Study for only 3 minutes then stop
    vi.advanceTimersByTime(3 * 60 * 1000)
    
    const stopButton = screen.getByText('Stop')
    fireEvent.click(stopButton)
    
    // Should not save session (less than 5 minutes)
    expect(mockOnSessionComplete).not.toHaveBeenCalled()
  })

  it('displays progress ring correctly', () => {
    render(<StudyTimer onSessionComplete={mockOnSessionComplete} />)
    
    // Check that SVG progress ring is rendered
    const progressRings = screen.getAllByRole('img', { hidden: true })
    expect(progressRings.length).toBeGreaterThan(0)
  })

  it('shows study tips', () => {
    render(<StudyTimer onSessionComplete={mockOnSessionComplete} />)
    
    expect(screen.getByText('Study Timer Tips:')).toBeInTheDocument()
    expect(screen.getByText(/Focus completely during study blocks/)).toBeInTheDocument()
    expect(screen.getByText(/Use breaks to stretch/)).toBeInTheDocument()
  })

  it('handles break completion correctly', async () => {
    render(<StudyTimer onSessionComplete={mockOnSessionComplete} />)
    
    // Complete study session to start break
    const startButton = screen.getByText('Start Study')
    fireEvent.click(startButton)
    vi.advanceTimersByTime(45 * 60 * 1000)
    
    await waitFor(() => {
      expect(screen.getByText('Break Time')).toBeInTheDocument()
    })
    
    // Complete break (10 minutes)
    vi.advanceTimersByTime(10 * 60 * 1000)
    
    await waitFor(() => {
      expect(screen.getByText('Study Time')).toBeInTheDocument()
      expect(screen.getByText('45:00')).toBeInTheDocument()
      expect(screen.getByText('Start Study')).toBeInTheDocument()
    })
  })
})