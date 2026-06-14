-- CreateTable
CREATE TABLE "Kit" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'explorer',
    "icon" TEXT NOT NULL DEFAULT '🔰',
    "eyebrow" TEXT NOT NULL DEFAULT '',
    "title" TEXT NOT NULL,
    "subtitle" TEXT NOT NULL DEFAULT '',
    "desc" TEXT NOT NULL DEFAULT '',
    "image" TEXT NOT NULL DEFAULT '',
    "rating" DOUBLE PRECISION NOT NULL DEFAULT 4.5,
    "priceBuy" INTEGER NOT NULL DEFAULT 0,
    "priceRent" INTEGER NOT NULL DEFAULT 0,
    "pills" TEXT NOT NULL DEFAULT '[]',
    "checklist" TEXT NOT NULL DEFAULT '[]',
    "features" TEXT NOT NULL DEFAULT '[]',
    "boxItems" TEXT NOT NULL DEFAULT '[]',
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Kit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KitModule" (
    "id" TEXT NOT NULL,
    "kitId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KitModule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KitLesson" (
    "id" TEXT NOT NULL,
    "moduleId" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'concept',
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL DEFAULT '{}',
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KitLesson_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KitProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kitLessonId" TEXT NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT true,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KitProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KitOrder" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kitId" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'buy',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "paidAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "paymentId" TEXT NOT NULL DEFAULT '',
    "orderId" TEXT NOT NULL DEFAULT '',
    "shippedAt" TIMESTAMP(3),
    "returnAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KitOrder_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "KitProgress_userId_kitLessonId_key" ON "KitProgress"("userId", "kitLessonId");

-- AddForeignKey
ALTER TABLE "KitModule" ADD CONSTRAINT "KitModule_kitId_fkey" FOREIGN KEY ("kitId") REFERENCES "Kit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KitLesson" ADD CONSTRAINT "KitLesson_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "KitModule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KitProgress" ADD CONSTRAINT "KitProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KitProgress" ADD CONSTRAINT "KitProgress_kitLessonId_fkey" FOREIGN KEY ("kitLessonId") REFERENCES "KitLesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KitOrder" ADD CONSTRAINT "KitOrder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KitOrder" ADD CONSTRAINT "KitOrder_kitId_fkey" FOREIGN KEY ("kitId") REFERENCES "Kit"("id") ON DELETE CASCADE ON UPDATE CASCADE;
