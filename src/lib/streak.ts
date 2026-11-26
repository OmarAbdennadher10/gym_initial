import { MemberStreak } from '../types';

interface ActivityItem {
  date: string | Date;
}

/**
 * Calculates current streak, longest streak, grace days, and monthly visits
 * based on unique activity dates (check-ins and completed workout sessions).
 */
export function calculateUserStreakAndVisits(
  checkins: { checked_in_at: string }[] = [],
  workoutSessions: { started_at: string }[] = []
): { streak: MemberStreak; monthlyVisits: number } {
  // Extract all activity dates in local YYYY-MM-DD
  const dateSet = new Set<string>();

  const toLocalDateStr = (d: string | Date): string => {
    const dateObj = new Date(d);
    if (isNaN(dateObj.getTime())) return '';
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  checkins.forEach((c) => {
    if (c.checked_in_at) {
      const s = toLocalDateStr(c.checked_in_at);
      if (s) dateSet.add(s);
    }
  });

  workoutSessions.forEach((w) => {
    if (w.started_at) {
      const s = toLocalDateStr(w.started_at);
      if (s) dateSet.add(s);
    }
  });

  const now = new Date();
  const todayStr = toLocalDateStr(now);
  const currentYearMonth = todayStr.substring(0, 7); // YYYY-MM

  // Count visits for current month
  let monthlyVisits = 0;
  dateSet.forEach((d) => {
    if (d.startsWith(currentYearMonth)) {
      monthlyVisits += 1;
    }
  });

  if (dateSet.size === 0) {
    return {
      streak: {
        current_streak_days: 0,
        longest_streak_days: 0,
        grace_days_remaining: 1,
      },
      monthlyVisits: 0,
    };
  }

  // Sort unique dates descending
  const sortedDates = Array.from(dateSet).sort().reverse();

  // Helper to get difference in calendar days between two YYYY-MM-DD strings
  const diffInDays = (d1Str: string, d2Str: string): number => {
    const [y1, m1, day1] = d1Str.split('-').map(Number);
    const [y2, m2, day2] = d2Str.split('-').map(Number);
    const utc1 = Date.UTC(y1, m1 - 1, day1);
    const utc2 = Date.UTC(y2, m2 - 1, day2);
    return Math.round((utc1 - utc2) / (1000 * 60 * 60 * 24));
  };

  const mostRecentDateStr = sortedDates[0];
  const daysSinceLastActivity = diffInDays(todayStr, mostRecentDateStr);

  let currentStreak = 0;
  let graceRemaining = 1;

  if (daysSinceLastActivity === 0) {
    // Activity today!
    currentStreak = 1;
    let expectedDate = mostRecentDateStr;

    for (let i = 1; i < sortedDates.length; i++) {
      const gap = diffInDays(expectedDate, sortedDates[i]);
      if (gap === 1) {
        currentStreak += 1;
        expectedDate = sortedDates[i];
      } else {
        break;
      }
    }
  } else if (daysSinceLastActivity === 1) {
    // Activity was yesterday; today hasn't happened yet, streak is active
    currentStreak = 1;
    let expectedDate = mostRecentDateStr;

    for (let i = 1; i < sortedDates.length; i++) {
      const gap = diffInDays(expectedDate, sortedDates[i]);
      if (gap === 1) {
        currentStreak += 1;
        expectedDate = sortedDates[i];
      } else {
        break;
      }
    }
  } else if (daysSinceLastActivity === 2) {
    // Missed 1 day (yesterday), can use grace day
    graceRemaining = 0;
    currentStreak = 1;
    let expectedDate = mostRecentDateStr;

    for (let i = 1; i < sortedDates.length; i++) {
      const gap = diffInDays(expectedDate, sortedDates[i]);
      if (gap === 1) {
        currentStreak += 1;
        expectedDate = sortedDates[i];
      } else {
        break;
      }
    }
  } else {
    // Inactive for 3+ days, streak is reset
    currentStreak = 0;
    graceRemaining = 1;
  }

  // Calculate longest streak across history
  let longestStreak = 0;
  if (sortedDates.length > 0) {
    // Sort ascending to calculate all historical streaks
    const ascDates = Array.from(dateSet).sort();
    let tempStreak = 1;
    longestStreak = 1;

    for (let i = 1; i < ascDates.length; i++) {
      const gap = diffInDays(ascDates[i], ascDates[i - 1]);
      if (gap === 1) {
        tempStreak += 1;
      } else {
        tempStreak = 1;
      }
      if (tempStreak > longestStreak) {
        longestStreak = tempStreak;
      }
    }
  }

  longestStreak = Math.max(longestStreak, currentStreak);

  return {
    streak: {
      current_streak_days: currentStreak,
      longest_streak_days: longestStreak,
      grace_days_remaining: graceRemaining,
    },
    monthlyVisits,
  };
}
