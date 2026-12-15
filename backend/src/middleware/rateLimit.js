function createRateLimiter({ windowMs, max, message }) {
  const attempts = new Map();
  return (req, res, next) => {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const record = attempts.get(ip) || { count: 0, reset: now + windowMs };
    if (now > record.reset) {
      record.count = 0;
      record.reset = now + windowMs;
    }
    record.count += 1;
    attempts.set(ip, record);
    if (record.count > max) {
      return res.status(429).json({ error: message || 'Too many requests. Try again later.' });
    }
    next();
  };
}

module.exports = { createRateLimiter };
