'use client';

import { useId, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';

/** A round search button that opens into a field. It stays open while it holds text. */
export default function SearchExpand({ label, placeholder, value, onChange }: {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const wide = open || value !== '';

  const close = () => {
    onChange('');
    setOpen(false);
    input.current?.blur();
  };

  return (
    <div role="search" className={`search-expand ${wide ? 'is-open' : ''}`}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={wide}
        aria-controls={id}
        onClick={() => {
          setOpen(true);
          input.current?.focus();
        }}
        className="inline-flex h-[50px] w-[50px] flex-none items-center justify-center rounded-full"
      >
        <Search aria-hidden size={20} />
      </button>
      <input
        ref={input}
        id={id}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        aria-label={label}
        placeholder={placeholder}
        tabIndex={wide ? 0 : -1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === 'Escape' && close()}
        className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-mute"
      />
      {value !== '' && (
        <button
          type="button"
          aria-label="Clear search"
          onMouseDown={(e) => e.preventDefault()}
          onClick={close}
          className="inline-flex h-[50px] w-[46px] flex-none items-center justify-center"
        >
          <X aria-hidden size={18} />
        </button>
      )}
    </div>
  );
}
