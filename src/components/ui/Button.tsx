import type { ButtonHTMLAttributes, ReactNode } from 'react';
import styles from './Button.module.css';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** `primary`: the one main action in view. `secondary`: outlined. `quiet`: text-weight action. */
  variant?: 'primary' | 'secondary' | 'quiet';
  size?: 'md' | 'lg';
  /** Keyboard hint shown at the end, e.g. "Enter". Purely visual; wire the key yourself. */
  shortcut?: string;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  shortcut,
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[styles.button, styles[variant], styles[size], className].filter(Boolean).join(' ')}
      {...rest}
    >
      <span>{children}</span>
      {shortcut ? (
        <kbd className={styles.kbd} aria-hidden="true">
          {shortcut}
        </kbd>
      ) : null}
    </button>
  );
}
