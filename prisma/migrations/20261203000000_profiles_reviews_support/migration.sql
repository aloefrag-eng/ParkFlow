ALTER TABLE "User" ADD COLUMN "avatar" TEXT;
CREATE TYPE "TicketStatus" AS ENUM ('OPEN', 'CLOSED');
CREATE TABLE "Review" (
 "id" SERIAL PRIMARY KEY, "userId" INTEGER NOT NULL, "parkingSpaceId" INTEGER NOT NULL,
 "rating" INTEGER NOT NULL CHECK ("rating" BETWEEN 1 AND 5), "comment" TEXT NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "Review_parkingSpaceId_fkey" FOREIGN KEY ("parkingSpaceId") REFERENCES "ParkingSpace"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Review_userId_parkingSpaceId_key" ON "Review"("userId", "parkingSpaceId");
CREATE INDEX "Review_parkingSpaceId_idx" ON "Review"("parkingSpaceId");
CREATE TABLE "SupportTicket" (
 "id" SERIAL PRIMARY KEY, "userId" INTEGER NOT NULL, "subject" TEXT NOT NULL,
 "status" "TicketStatus" NOT NULL DEFAULT 'OPEN', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "SupportTicket_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "SupportTicket_userId_idx" ON "SupportTicket"("userId");
CREATE TABLE "SupportMessage" (
 "id" SERIAL PRIMARY KEY, "ticketId" INTEGER NOT NULL, "authorId" INTEGER NOT NULL, "body" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "SupportMessage_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "SupportTicket"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 CONSTRAINT "SupportMessage_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "SupportMessage_ticketId_createdAt_idx" ON "SupportMessage"("ticketId", "createdAt");
