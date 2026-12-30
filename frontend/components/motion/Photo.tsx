'use client';

import { useEffect, useRef, useState } from 'react';
import Image, { type ImageProps } from 'next/image';

/** next/image that shimmers while it loads, then settles into place. The parent needs a set size. */
export default function Photo({ className = '', alt, ...props }: ImageProps) {
  const ref = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<'plain' | 'waiting' | 'loaded'>('plain');

  // The server sends the picture visible, so it shows without JavaScript. It is only
  // held back when it is still on its way once the page has started.
  useEffect(() => {
    if (ref.current && !ref.current.complete) setState('waiting');
  }, []);

  return (
    <>
      {state === 'waiting' && <span aria-hidden className="skeleton absolute inset-0" />}
      <Image
        ref={ref}
        alt={alt}
        className={`photo ${state === 'waiting' ? 'is-waiting' : ''} ${className}`}
        onLoad={() => setState('loaded')}
        onError={() => setState('loaded')}
        {...props}
      />
    </>
  );
}
