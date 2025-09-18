import puppeteer from 'puppeteer'
import { formatISTDate } from '@gate-tracker/shared'

interface CalendarPDFOptions {
  month: number
  year: number
  format: 'A2' | 'A3'
  userName: string
  studySessions: any[]
  achievements: any[]
}

export async function generateCalendarPDF(options: CalendarPDFOptions): Promise<Buffer> {
  const { month, year, format, userName, studySessions, achievements } = options
  
  // Create calendar HTML
  const html = generateCalendarHTML(options)
  
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  })
  
  try {
    const page = await browser.newPage()
    await page.setContent(html, { waitUntil: 'networkidle0' })
    
    // Set page format for Indian print shops
    const pdfOptions: any = {
      format: format,
      printBackground: true,
      margin: {
        top: '10mm',
        right: '10mm',
        bottom: '10mm',
        left: '10mm',
      },
      preferCSSPageSize: true,
    }
    
    const pdfBuffer = await page.pdf(pdfOptions)
    return pdfBuffer
  } finally {
    await browser.close()
  }
}

function generateCalendarHTML(options: CalendarPDFOptions): string {
  const { month, year, format, userName, studySessions, achievements } = options
  
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]
  
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  
  // Calculate calendar grid
  const firstDay = new Date(year, month - 1, 1)
  const lastDay = new Date(year, month, 0)
  const daysInMonth = lastDay.getDate()
  const startingDayOfWeek = firstDay.getDay()
  
  // Create session lookup
  const sessionLookup = new Map()
  studySessions.forEach(session => {
    const dateStr = formatISTDate(session.date)
    sessionLookup.set(dateStr, session)
  })
  
  // Create achievement lookup
  const achievementLookup = new Map()
  achievements.forEach(achievement => {
    const dateStr = formatISTDate(achievement.earnedAt)
    if (!achievementLookup.has(dateStr)) {
      achievementLookup.set(dateStr, [])
    }
    achievementLookup.get(dateStr).push(achievement)
  })
  
  // Generate calendar cells
  let calendarCells = ''
  let currentDate = 1
  
  // Generate 6 weeks (42 cells)
  for (let week = 0; week < 6; week++) {
    calendarCells += '<tr>'
    
    for (let day = 0; day < 7; day++) {
      const cellIndex = week * 7 + day
      
      if (cellIndex < startingDayOfWeek || currentDate > daysInMonth) {
        // Empty cell
        calendarCells += '<td class="empty-cell"></td>'
      } else {
        // Date cell
        const cellDate = new Date(year, month - 1, currentDate)
        const dateStr = formatISTDate(cellDate)
        const session = sessionLookup.get(dateStr)
        const dayAchievements = achievementLookup.get(dateStr) || []
        
        const hasStudy = !!session
        const studyBlocks = session?.studyBlocks || 0
        const dailyWin = session?.dailyWin || ''
        
        let cellClass = 'date-cell'
        if (hasStudy) cellClass += ' has-study'
        if (dayAchievements.length > 0) cellClass += ' has-achievement'
        
        calendarCells += `
          <td class="${cellClass}">
            <div class="date-number">${currentDate}</div>
            <div class="study-blocks">
              ${studyBlocks > 0 ? '●'.repeat(Math.min(studyBlocks, 8)) : ''}
            </div>
            <div class="achievements">
              ${dayAchievements.map(a => getBadgeEmoji(a.badgeType)).join('')}
            </div>
            <div class="daily-win">
              ${dailyWin ? dailyWin.substring(0, 20) + (dailyWin.length > 20 ? '...' : '') : ''}
            </div>
            <div class="handwriting-space"></div>
          </td>
        `
        currentDate++
      }
    }
    
    calendarCells += '</tr>'
    
    if (currentDate > daysInMonth) break
  }
  
  const fontSize = format === 'A2' ? '16px' : '14px'
  const cellHeight = format === 'A2' ? '120px' : '100px'
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>GATE CSE 2026 Study Calendar - ${monthNames[month - 1]} ${year}</title>
      <style>
        @page {
          size: ${format};
          margin: 10mm;
        }
        
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: 'Arial', sans-serif;
          font-size: ${fontSize};
          color: #333;
          background: white;
        }
        
        .calendar-container {
          width: 100%;
          height: 100vh;
          display: flex;
          flex-direction: column;
        }
        
        .header {
          text-align: center;
          margin-bottom: 20px;
          padding: 20px 0;
          border-bottom: 3px solid #2563eb;
        }
        
        .title {
          font-size: ${format === 'A2' ? '36px' : '28px'};
          font-weight: bold;
          color: #1e40af;
          margin-bottom: 10px;
        }
        
        .subtitle {
          font-size: ${format === 'A2' ? '20px' : '16px'};
          color: #64748b;
          margin-bottom: 5px;
        }
        
        .student-name {
          font-size: ${format === 'A2' ? '18px' : '14px'};
          color: #059669;
          font-weight: bold;
        }
        
        .calendar-table {
          width: 100%;
          border-collapse: collapse;
          flex: 1;
        }
        
        .day-header {
          background: #f1f5f9;
          font-weight: bold;
          text-align: center;
          padding: 10px;
          border: 2px solid #cbd5e1;
          font-size: ${format === 'A2' ? '18px' : '14px'};
        }
        
        .date-cell {
          border: 2px solid #cbd5e1;
          height: ${cellHeight};
          width: 14.28%;
          vertical-align: top;
          padding: 8px;
          position: relative;
          background: white;
        }
        
        .date-cell.has-study {
          background: #f0f9ff;
          border-color: #0ea5e9;
        }
        
        .date-cell.has-achievement {
          background: #fefce8;
          border-color: #eab308;
        }
        
        .date-cell.has-study.has-achievement {
          background: linear-gradient(45deg, #f0f9ff 50%, #fefce8 50%);
        }
        
        .empty-cell {
          border: 1px solid #e2e8f0;
          height: ${cellHeight};
          background: #f8fafc;
        }
        
        .date-number {
          font-size: ${format === 'A2' ? '20px' : '16px'};
          font-weight: bold;
          color: #1e293b;
          margin-bottom: 5px;
        }
        
        .study-blocks {
          font-size: ${format === 'A2' ? '16px' : '12px'};
          color: #0ea5e9;
          margin-bottom: 3px;
          line-height: 1;
        }
        
        .achievements {
          font-size: ${format === 'A2' ? '14px' : '12px'};
          margin-bottom: 3px;
        }
        
        .daily-win {
          font-size: ${format === 'A2' ? '10px' : '8px'};
          color: #059669;
          font-style: italic;
          margin-bottom: 5px;
          line-height: 1.2;
        }
        
        .handwriting-space {
          flex: 1;
          min-height: ${format === 'A2' ? '40px' : '30px'};
          border-top: 1px dotted #cbd5e1;
          margin-top: 5px;
        }
        
        .legend {
          margin-top: 15px;
          padding: 10px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          font-size: ${format === 'A2' ? '12px' : '10px'};
        }
        
        .legend-item {
          display: inline-block;
          margin-right: 20px;
          margin-bottom: 5px;
        }
        
        .legend-symbol {
          font-weight: bold;
          margin-right: 5px;
        }
        
        @media print {
          body { -webkit-print-color-adjust: exact; }
        }
      </style>
    </head>
    <body>
      <div class="calendar-container">
        <div class="header">
          <div class="title">GATE CSE 2026 Study Calendar</div>
          <div class="subtitle">${monthNames[month - 1]} ${year}</div>
          <div class="student-name">${userName}</div>
        </div>
        
        <table class="calendar-table">
          <thead>
            <tr>
              ${daysOfWeek.map(day => `<th class="day-header">${day}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${calendarCells}
          </tbody>
        </table>
        
        <div class="legend">
          <div class="legend-item">
            <span class="legend-symbol" style="color: #0ea5e9;">●</span>
            Study Block (45 min)
          </div>
          <div class="legend-item">
            <span class="legend-symbol">🔥</span>
            Streak Achievement
          </div>
          <div class="legend-item">
            <span class="legend-symbol">⭐</span>
            Perfect Week
          </div>
          <div class="legend-item">
            <span class="legend-symbol">🏆</span>
            Major Achievement
          </div>
          <div class="legend-item">
            <span class="legend-symbol">💪</span>
            Gym + Study
          </div>
          <div class="legend-item">
            <span class="legend-symbol" style="color: #059669;">Italic text:</span>
            Daily Win
          </div>
        </div>
      </div>
    </body>
    </html>
  `
}

function getBadgeEmoji(badgeType: string): string {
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