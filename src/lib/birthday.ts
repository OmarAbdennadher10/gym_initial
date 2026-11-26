import confetti from 'canvas-confetti';

export const BIRTHDAY_MOTIVATIONAL_QUOTES = [
  "Today is not just another year older—it's another 365 days of relentless dedication, discipline, and milestones. Keep conquering your limits!",
  "Age is merely the count of how many years you've been dominating the iron. Step up, lift heavy, and own your greatness today!",
  "The best birthday gift you can ever give yourself is being in the best shape, mindset, and strength of your life. Make this year unforgettable!",
  "Another year stronger, faster, and more resilient. The weights don't know your age—they only know your work ethic. Happy Birthday, Champion!",
  "Every birthday is a new set, a new rep, and a new personal record waiting to be broken. Celebrate with sweat, discipline, and glory!",
  "You're not getting older; you're leveling up. May your year ahead be filled with PRs, unstoppable energy, and total victory!",
];

/**
 * Checks whether today matches the member's birth date (month and day match).
 * Accepts YYYY-MM-DD, YYYY/MM/DD, or MM-DD.
 */
export function isUserBirthday(birthDate?: string | null): boolean {
  if (!birthDate) return false;

  try {
    const today = new Date();
    const currentMonth = today.getMonth() + 1; // 1 - 12
    const currentDay = today.getDate(); // 1 - 31

    const parts = birthDate.trim().split(/[-/]/);

    if (parts.length === 3) {
      // YYYY-MM-DD
      const bMonth = parseInt(parts[1], 10);
      const bDay = parseInt(parts[2], 10);
      return bMonth === currentMonth && bDay === currentDay;
    } else if (parts.length === 2) {
      // MM-DD
      const bMonth = parseInt(parts[0], 10);
      const bDay = parseInt(parts[1], 10);
      return bMonth === currentMonth && bDay === currentDay;
    }

    return false;
  } catch (_) {
    return false;
  }
}

/**
 * Returns a deterministic, consistent motivational quote for the user on their birthday.
 */
export function getBirthdayMotivationalQuote(userId?: string): string {
  if (!userId) return BIRTHDAY_MOTIVATIONAL_QUOTES[0];

  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = (hash << 5) - hash + userId.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % BIRTHDAY_MOTIVATIONAL_QUOTES.length;
  return BIRTHDAY_MOTIVATIONAL_QUOTES[index];
}

/**
 * Triggers an energetic celebratory confetti burst.
 */
export function triggerBirthdayConfetti() {
  try {
    // 1. Center big pop
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#CCFF00', '#00E5FF', '#FF3B30', '#FFFFFF', '#FFB020'],
      zIndex: 9999,
    });

    // 2. Left side cannon
    setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.7 },
        colors: ['#CCFF00', '#00E5FF', '#FFB020'],
        zIndex: 9999,
      });
    }, 200);

    // 3. Right side cannon
    setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.7 },
        colors: ['#CCFF00', '#00E5FF', '#FF3B30'],
        zIndex: 9999,
      });
    }, 400);
  } catch (_) {}
}
