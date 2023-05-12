import { MouseEvent, MouseEventHandler, useCallback, useRef } from 'react';

//From https://github.com/minwork/use-double-tap/blob/master/src/index.ts

export function useDoubleTap<Target = Element>(
  onDoubleTap: MouseEventHandler<Target>,
  threshold: number = 300,
  options?: {
    onSingleTap?: MouseEventHandler<Target>;
  }
): { onClick: MouseEventHandler<Target> } {
  const timer = useRef<NodeJS.Timeout | null>(null);

  const handler = useCallback<MouseEventHandler<Target>>(
    (event: MouseEvent<Target>) => {
      if (!timer.current) {
        timer.current = setTimeout(() => {
          if (options?.onSingleTap) {
            options?.onSingleTap(event);
          }
          timer.current = null;
        }, threshold);
      } else {
        clearTimeout(timer.current);
        timer.current = null;
        onDoubleTap && onDoubleTap(event);
      }
    },
    [onDoubleTap, threshold, options?.onSingleTap]
  );

  return {
    onClick: handler,
  };
}
