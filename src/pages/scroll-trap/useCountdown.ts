import { useEffect, useRef, useState } from "react";

interface UseCountdownOptions {
  onExpire?: () => void;
}

export function useCountdown(totalSeconds: number, { onExpire }: UseCountdownOptions = {}) {
  const [remaining, setRemaining] = useState(totalSeconds);
  const [running, setRunning] = useState(false);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setRunning(false);
          if (onExpireRef.current) onExpireRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  return {
    remaining,
    running,
    start: () => {
      setRemaining(totalSeconds);
      setRunning(true);
    },
    stop: () => setRunning(false),
    reset: () => {
      setRunning(false);
      setRemaining(totalSeconds);
    },
  };
}
