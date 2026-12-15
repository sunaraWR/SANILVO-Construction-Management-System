import { useEffect, useState } from 'react';

const DEFAULT_IMAGES = ['/slide-1.png', '/slide-2.png', '/slide-3.png', '/slide-4.png'];

// Shared clock so every slideshow instance shows the same image at the same time.
let sharedIndex = 0;
let sharedTimer = null;
const listeners = new Set();

function startSharedTimer(length, intervalMs) {
  if (sharedTimer || length <= 1) return;
  sharedTimer = setInterval(() => {
    sharedIndex = (sharedIndex + 1) % length;
    listeners.forEach((notify) => notify(sharedIndex));
  }, intervalMs);
}

export default function BackgroundSlideshow({
  images = DEFAULT_IMAGES,
  intervalMs = 5000,
  className = 'absolute inset-0',
  position = 'bg-center',
}) {
  const [index, setIndex] = useState(sharedIndex);

  useEffect(() => {
    listeners.add(setIndex);
    startSharedTimer(images.length, intervalMs);
    setIndex(sharedIndex);
    return () => {
      listeners.delete(setIndex);
      if (listeners.size === 0 && sharedTimer) {
        clearInterval(sharedTimer);
        sharedTimer = null;
      }
    };
  }, [images.length, intervalMs]);

  return (
    <div className={`overflow-hidden ${className}`} aria-hidden="true">
      {images.map((src, i) => (
        <div
          key={src}
          className={`absolute inset-0 bg-cover ${position} transition-opacity duration-1000 ease-in-out ${
            i === index % images.length ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ backgroundImage: `url(${src})` }}
        />
      ))}
    </div>
  );
}
