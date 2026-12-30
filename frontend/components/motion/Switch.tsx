import type { InputHTMLAttributes } from 'react';

/**
 * An on/off switch whose knob squashes while pressed and stretches as it slides.
 * It is a normal checkbox underneath, so forms and `defaultChecked` work as usual.
 */
export default function Switch({ className = '', ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  return <input type="checkbox" role="switch" className={`switch ${className}`} {...props} />;
}
