import { cn } from '@/utils/cn';

interface ProgressProps {
  value: number;
  className?: string;
  indicatorClassName?: string;
  color?: string;
}

export function Progress({ value, className, indicatorClassName, color }: ProgressProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        'relative h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800',
        className
      )}
    >
      <div
        className={cn(
          'h-full rounded-full bg-primary transition-all duration-300 ease-out',
          indicatorClassName
        )}
        style={{ width: `${clamped}%`, ...(color ? { backgroundColor: color } : {}) }}
      />
    </div>
  );
}
