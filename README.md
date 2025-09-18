# 🎯 GATE CSE 2026 Study Tracker

## 🚀 Production-Ready Study Tracking System

A comprehensive study tracker built for GATE CSE 2026 preparation with advanced features:

### ✨ **Core Features**
- **45/10 Pomodoro Timer** with subject tracking (GATE Theory, DSA, ML, Java)
- **XP/Gamification System** with levels and achievements
- **Girlfriend Sharing Dashboard** for motivation and progress sharing
- **Spaced Repetition System** for optimal learning retention
- **PDF Calendar Generation** for study planning
- **Real-time WebSocket Notifications**

### 🏗️ **Architecture**
- **Frontend**: Next.js 14 with TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes (simplified from Fastify)
- **Database**: Prisma with PostgreSQL
- **Real-time**: WebSocket integration
- **Deployment**: Vercel (Frontend) + Railway (Database)

### 🎮 **Gamification Features**
- **XP System**: Earn points for study sessions and achievements
- **Level Progression**: Square root formula for balanced advancement
- **Achievement Badges**: Streak rewards, perfect weeks, early bird bonuses
- **Energy Tracking**: Gym timing correlation with study performance

### 💕 **Girlfriend Sharing**
- **Secure Token-based Sharing** of study progress
- **Real-time Updates** on achievements and milestones
- **Encouragement System** with comments and reactions
- **Privacy Controls** for selective sharing

## 🚀 **Quick Start**

### Prerequisites
- Node.js 18+ 
- PostgreSQL database
- npm or pnpm

### Installation
```bash
# Clone repository
git clone https://github.com/yash240602/Planner.git
cd Planner

# Install dependencies
npm install

# Setup environment variables
cp .env.example .env.local
# Edit .env.local with your database URL and secrets

# Run database migrations
npm run db:migrate

# Start development server
npm run dev
```

### Environment Variables
```env
DATABASE_URL="postgresql://username:password@localhost:5432/gate_tracker"
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
NEXTAUTH_SECRET="your-nextauth-secret"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

## 📱 **Usage**

### Study Session
1. **Select Subject**: Choose from GATE Theory, DSA, ML, or Java
2. **Set Energy Level**: Track your energy before studying (1-10)
3. **Start Timer**: 45-minute focus sessions with 10-minute breaks
4. **Track Progress**: Automatic XP calculation and achievement unlocking

### Girlfriend Sharing
1. **Generate Share Link**: Create secure token for girlfriend access
2. **Share Progress**: Real-time updates on study sessions and achievements
3. **Receive Encouragement**: Comments and reactions from your girlfriend
4. **Celebrate Together**: Achievement notifications and milestone celebrations

## 🏆 **Achievement System**

### Study Achievements
- **First Steps**: Complete your first study session (+50 XP)
- **Streak Master**: 7-day study streak (+100 XP)
- **Marathon Runner**: 30-day study streak (+500 XP)
- **Perfect Week**: 7 consecutive days with 4+ study blocks (+200 XP)

### Performance Achievements
- **Early Bird**: 5 morning study sessions (+100 XP)
- **Night Owl**: 5 evening study sessions (+100 XP)
- **Gym Warrior**: 10 study sessions after gym (+150 XP)
- **Perfect Retrieval**: 95%+ accuracy in spaced repetition (+25 XP)

## 📊 **Analytics & Insights**

### Study Analytics
- **Daily/Weekly/Monthly Progress** tracking
- **Subject-wise Time Distribution** 
- **Energy Level Correlation** with gym timing
- **Streak Analysis** and consistency metrics

### Performance Insights
- **Optimal Study Times** based on energy levels
- **Gym Impact Analysis** on study performance
- **Spaced Repetition Effectiveness** tracking
- **Achievement Progress** and milestone predictions

## 🛠️ **Technical Architecture**

### Frontend Stack
- **Next.js 14**: React framework with App Router
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first styling
- **Framer Motion**: Smooth animations
- **React Hook Form**: Form management
- **Zod**: Runtime type validation

### Backend Stack
- **Next.js API Routes**: Serverless backend
- **Prisma**: Type-safe database ORM
- **PostgreSQL**: Relational database
- **JWT**: Authentication tokens
- **WebSocket**: Real-time communication

### Production Features
- **Background PDF Generation** with BullMQ
- **Scalable WebSocket Service** with Redis Pub/Sub
- **CI/CD Pipeline** with GitHub Actions
- **Performance Monitoring** and health checks
- **Security Hardening** with rate limiting and input sanitization

## 🚀 **Deployment**

### Vercel (Recommended)
```bash
# Deploy to Vercel
npm run build
vercel --prod
```

### Railway Database
```bash
# Deploy PostgreSQL to Railway
railway login
railway new
railway add postgresql
```

### Environment Setup
1. **Database**: Set up PostgreSQL on Railway/Supabase
2. **Environment Variables**: Configure in Vercel dashboard
3. **Domain**: Connect custom domain (optional)
4. **Monitoring**: Set up error tracking and analytics

## 📈 **Roadmap**

### Phase 1: Core Features ✅
- [x] Pomodoro timer with subject tracking
- [x] XP system and achievements
- [x] Girlfriend sharing dashboard
- [x] Basic spaced repetition

### Phase 2: Advanced Features 🚧
- [ ] PDF calendar generation (background processing)
- [ ] Advanced analytics dashboard
- [ ] Mobile app (React Native)
- [ ] Study group features

### Phase 3: AI Integration 🔮
- [ ] AI-powered study recommendations
- [ ] Personalized achievement suggestions
- [ ] Smart break timing optimization
- [ ] GATE question difficulty adaptation

## 🤝 **Contributing**

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 **License**

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 **Acknowledgments**

- **GATE CSE 2026 Aspirants** for inspiration and feedback
- **Open Source Community** for amazing tools and libraries
- **Girlfriend Support System** for motivation and encouragement

## 📞 **Support**

- **Issues**: [GitHub Issues](https://github.com/yash240602/Planner/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yash240602/Planner/discussions)
- **Email**: yash240602@gmail.com

---

**Built with ❤️ for GATE CSE 2026 success! 🎯📚💪**