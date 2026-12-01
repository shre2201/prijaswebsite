-- Reviews fetched from Google Maps (replaced on every sync) and the sync status row.
CREATE TABLE "GoogleReview" (
    "id" TEXT NOT NULL,
    "authorName" TEXT NOT NULL,
    "authorUri" TEXT,
    "authorPhotoUri" TEXT,
    "rating" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "relativeTime" TEXT,
    "publishTime" TIMESTAMP(3),
    "reviewUri" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GoogleReview_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "GoogleReviewSync" (
    "id" TEXT NOT NULL DEFAULT 'google',
    "placeId" TEXT,
    "placeName" TEXT,
    "rating" DOUBLE PRECISION,
    "userRatingCount" INTEGER,
    "mapsUri" TEXT,
    "syncedAt" TIMESTAMP(3),
    "lastAttemptAt" TIMESTAMP(3),
    "lastError" TEXT,

    CONSTRAINT "GoogleReviewSync_pkey" PRIMARY KEY ("id")
);
