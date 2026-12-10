/**
 * Failed-attempt limiter for the public attendance endpoints.
 *
 * An employee ID is not a secret, so QR attendance also verifies the
 * employee's 6-digit authenticator code. This caps incorrect code guesses
 * per employee and network address inside a time window.
 *
 * State is in process memory. On a serverless host each instance has its own
 * counter, so the effective limit is looser there.
 */
export const createLimiter = ({ max, windowMs }) => {
  const hits = new Map();

  const live = (key, now) => {
    const entry = hits.get(key);
    if (!entry || now - entry.first > windowMs) {
      hits.delete(key);
      return null;
    }
    return entry;
  };

  return {
    /** Seconds until the key may try again, or 0 if it is not blocked. */
    blockedFor(key, now = Date.now()) {
      const entry = live(key, now);
      if (!entry || entry.count < max) return 0;
      return Math.ceil((entry.first + windowMs - now) / 1000);
    },
    fail(key, now = Date.now()) {
      const entry = live(key, now);
      if (entry) entry.count += 1;
      else hits.set(key, { count: 1, first: now });
    },
    clear(key) {
      hits.delete(key);
    },
  };
};
