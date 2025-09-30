import { prisma } from './prisma';

const GENERATION_LIMIT = 30; // per hour
const QUERY_LIMIT = 60; // per hour
const WINDOW_MS = 60 * 60 * 1000; // 1 hour

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

/**
 * Check and enforce rate limits for a user
 */
export async function checkRateLimit(
  userId: string,
  type: 'generation' | 'query'
): Promise<RateLimitResult> {
  const limit = type === 'generation' ? GENERATION_LIMIT : QUERY_LIMIT;
  const now = new Date();
  const resetAt = new Date(now.getTime() + WINDOW_MS);

  // Get or create rate limit record
  let userLimit = await prisma.userRateLimit.findUnique({
    where: { userId },
  });

  if (!userLimit) {
    // Create new record
    userLimit = await prisma.userRateLimit.create({
      data: {
        userId,
        generationCount: type === 'generation' ? 1 : 0,
        queryCount: type === 'query' ? 1 : 0,
        resetAt,
      },
    });

    return {
      allowed: true,
      remaining: limit - 1,
      resetAt,
    };
  }

  // Check if window has expired
  if (userLimit.resetAt < now) {
    // Reset counters
    userLimit = await prisma.userRateLimit.update({
      where: { userId },
      data: {
        generationCount: type === 'generation' ? 1 : 0,
        queryCount: type === 'query' ? 1 : 0,
        resetAt,
      },
    });

    return {
      allowed: true,
      remaining: limit - 1,
      resetAt,
    };
  }

  // Check current count
  const currentCount =
    type === 'generation' ? userLimit.generationCount : userLimit.queryCount;

  if (currentCount >= limit) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: userLimit.resetAt,
    };
  }

  // Increment counter
  await prisma.userRateLimit.update({
    where: { userId },
    data: {
      ...(type === 'generation' && {
        generationCount: { increment: 1 },
      }),
      ...(type === 'query' && {
        queryCount: { increment: 1 },
      }),
    },
  });

  return {
    allowed: true,
    remaining: limit - currentCount - 1,
    resetAt: userLimit.resetAt,
  };
}