# API Documentation

## Base URL
- Development: `http://localhost:3001/api`
- Production: `https://your-api-domain.com/api`

## Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

### Auth Endpoints

#### POST /auth/register
Register a new user.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securepassword123",
  "timezone": "Asia/Kolkata"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_id",
      "name": "John Doe",
      "email": "john@example.com",
      "timezone": "Asia/Kolkata",
      "createdAt": "2025-01-01T00:00:00Z"
    },
    "token": "jwt_token"
  },
  "message": "Registration successful"
}
```

#### POST /auth/login
Login user.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "securepassword123"
}
```

#### GET /auth/profile
Get current user profile. (Protected)

#### POST /auth/logout
Logout user. (Protected)

### Study Session Endpoints

#### POST /study/session
Create or update study session. (Protected)

**Request Body:**
```json
{
  "date": "2025-01-01",
  "gateTopic": "Operating Systems",
  "dsaProblems": 5,
  "mlConcept": "Linear Regression",
  "javaTask": "Spring Boot API",
  "gymTiming": "MORNING",
  "energyBefore": 7,
  "energyAfter": 9,
  "dailyWin": "Completed OS chapter",
  "studyBlocks": 6,
  "totalMinutes": 270
}
```

#### GET /study/session/:date
Get study session by date. (Protected)

#### GET /study/sessions
Get study sessions with pagination. (Protected)

**Query Parameters:**
- `startDate`: Start date (YYYY-MM-DD)
- `endDate`: End date (YYYY-MM-DD)
- `limit`: Number of sessions (default: 30)
- `offset`: Offset for pagination (default: 0)

#### GET /study/stats
Get study statistics. (Protected)

**Query Parameters:**
- `period`: Number of days (default: 30)

### Spaced Repetition Endpoints

#### POST /spaced-repetition/topic
Add topic for spaced repetition. (Protected)

**Request Body:**
```json
{
  "topic": "Binary Search Trees",
  "subjectType": "DSA_PRACTICE",
  "firstLearned": "2025-01-01",
  "nextReview": "2025-01-02",
  "intervalDays": 1,
  "accuracyScore": 80,
  "masteryLevel": "LEARNING"
}
```

#### GET /spaced-repetition/due
Get due reviews. (Protected)

#### POST /spaced-repetition/review/:id
Submit review result. (Protected)

**Request Body:**
```json
{
  "accuracy": 85
}
```

#### GET /spaced-repetition/topics
Get all topics. (Protected)

**Query Parameters:**
- `subjectType`: Filter by subject type
- `masteryLevel`: Filter by mastery level

### Girlfriend Sharing Endpoints

#### POST /girlfriend/share
Create girlfriend sharing token. (Protected)

**Request Body:**
```json
{
  "girlfriendName": "Jane Doe",
  "permissions": {
    "viewProgress": true,
    "viewAchievements": true,
    "addComments": true,
    "viewCalendar": false
  },
  "expiryDays": 30
}
```

#### GET /girlfriend/progress/:token
Get shared progress (girlfriend view). (Public)

#### POST /girlfriend/comment/:token
Add girlfriend comment. (Public)

**Request Body:**
```json
{
  "message": "Great job today! Keep it up! 💪",
  "type": "comment"
}
```

#### DELETE /girlfriend/share
Revoke girlfriend sharing. (Protected)

#### GET /girlfriend/share/status
Get current sharing status. (Protected)

### Achievement Endpoints

#### GET /achievements
Get user achievements. (Protected)

#### GET /achievements/stats
Get achievement statistics. (Protected)

#### POST /achievements/check
Manually trigger achievement check. (Protected)

### Calendar Endpoints

#### POST /calendar/generate
Generate calendar PDF. (Protected)

**Request Body:**
```json
{
  "month": 1,
  "year": 2025,
  "format": "A3"
}
```

#### GET /calendar/pdfs
Get user's calendar PDFs. (Protected)

#### GET /calendar/data/:year/:month
Get calendar data for web view. (Protected)

#### DELETE /calendar/pdf/:id
Delete calendar PDF. (Protected)

## WebSocket Events

### Student Connection
Connect to: `/ws/student`

**Authentication:**
```json
{
  "type": "AUTH",
  "token": "jwt_token"
}
```

**Events Received:**
- `NOTIFICATION`: General notifications
- `GIRLFRIEND_COMMENT`: Comments from girlfriend
- `ACHIEVEMENT_EARNED`: New achievement earned
- `STREAK_UPDATED`: Streak milestone reached

### Girlfriend Connection
Connect to: `/ws/girlfriend/:token`

**Events Received:**
- `PROGRESS_UPDATE`: Student progress updates
- `ACHIEVEMENT_EARNED`: Student achievements

**Events Sent:**
```json
{
  "type": "COMMENT",
  "message": "Great job today!"
}
```

## Error Responses

All endpoints return errors in this format:

```json
{
  "success": false,
  "error": "Error Type",
  "message": "Detailed error message",
  "details": [] // Optional validation details
}
```

### Common Error Codes

- `400`: Bad Request - Invalid input data
- `401`: Unauthorized - Authentication required
- `403`: Forbidden - Access denied
- `404`: Not Found - Resource not found
- `409`: Conflict - Resource already exists
- `429`: Too Many Requests - Rate limit exceeded
- `500`: Internal Server Error - Server error

## Rate Limiting

- **Default**: 100 requests per 15 minutes per IP
- **Authentication**: 5 requests per minute per IP
- **Girlfriend sharing**: 50 requests per hour per token

## Data Types

### Enums

**GymTiming:**
- `NONE`
- `MORNING`
- `EVENING`

**SubjectType:**
- `GATE_THEORY`
- `DSA_PRACTICE`
- `ML_LEARNING`
- `JAVA_BACKEND`

**MasteryLevel:**
- `LEARNING`
- `REVIEWING`
- `MASTERED`

**BadgeType:**
- `STREAK_7`
- `STREAK_30`
- `PERFECT_WEEK`
- `MONTHLY_CHAMPION`
- `EARLY_BIRD`
- `NIGHT_OWL`
- `GYM_WARRIOR`
- `CONSISTENCY_KING`

**CalendarSize:**
- `A2`
- `A3`

## Pagination

Paginated endpoints return:

```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "total": 100,
    "limit": 30,
    "offset": 0,
    "hasMore": true
  }
}
```

## Caching

- **Study sessions**: 1 hour
- **Spaced reviews**: 30 minutes
- **Achievements**: 1 hour
- **User sessions**: 24 hours
- **Girlfriend tokens**: Token expiry time