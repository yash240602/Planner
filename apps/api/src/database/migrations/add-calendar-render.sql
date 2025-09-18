-- Add CalendarRender table for PDF queue tracking
CREATE TABLE IF NOT EXISTS "CalendarRender" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "size" TEXT NOT NULL DEFAULT 'A2',
    "pdfUrl" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CalendarRender_pkey" PRIMARY KEY ("id")
);

-- Create unique constraint for user/month/year combination
CREATE UNIQUE INDEX "CalendarRender_userId_month_year_key" ON "CalendarRender"("userId", "month", "year");

-- Add foreign key constraint
ALTER TABLE "CalendarRender" ADD CONSTRAINT "CalendarRender_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;