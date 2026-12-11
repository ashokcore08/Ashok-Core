import { useEffect, useState } from 'react';
import { animate, useReducedMotion } from 'framer-motion';

export function AnimatedCounter({ value }: { value: number }) {
  const shouldReduce = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(shouldReduce ? value : 0);

  useEffect(() => {
    if (shouldReduce) {
      setDisplayValue(value);
      return;
    }

    const controls = animate(0, value, {
      duration: 0.9,
      ease: 'easeOut',
      onUpdate: (latest) => setDisplayValue(Math.round(latest)),
    });

    return () => controls.stop();
  }, [value, shouldReduce]);

  return <span className="tabular-nums">{displayValue.toLocaleString('en-IN')}</span>;
}
