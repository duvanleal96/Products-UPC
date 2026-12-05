'use client';

import { forwardRef, useId, useState } from 'react';
import type { InputHTMLAttributes, KeyboardEvent } from 'react';
import { Icon } from '@/components/Icon';
import styles from './PasswordInput.module.css';

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  invalid?: boolean;
};

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput({ invalid, onKeyDown, onKeyUp, onBlur, id, className, ...rest }, ref) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const [visible, setVisible] = useState(false);
    const [capsLock, setCapsLock] = useState(false);

    const detectCaps = (e: KeyboardEvent<HTMLInputElement>) => {
      if (typeof e.getModifierState === 'function') {
        setCapsLock(e.getModifierState('CapsLock'));
      }
    };

    return (
      <div className={styles.wrapper}>
        <div className={styles.control}>
          <span className={styles.lead}>
            <Icon name="lock" size={16} />
          </span>
          <input
            {...rest}
            ref={ref}
            id={inputId}
            type={visible ? 'text' : 'password'}
            aria-invalid={invalid ? 'true' : 'false'}
            className={[styles.input, className].filter(Boolean).join(' ')}
            onKeyDown={(e) => {
              detectCaps(e);
              onKeyDown?.(e);
            }}
            onKeyUp={(e) => {
              detectCaps(e);
              onKeyUp?.(e);
            }}
            onBlur={(e) => {
              setCapsLock(false);
              onBlur?.(e);
            }}
          />
          <button
            type="button"
            className={styles.toggle}
            aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={visible}
            aria-controls={inputId}
            onClick={() => setVisible((v) => !v)}
          >
            <Icon name={visible ? 'eye-off' : 'eye'} />
          </button>
        </div>
        {capsLock && (
          <p className={styles.caps} role="status">
            <Icon name="alert" size={14} />
            <span>Bloq Mayús está activado</span>
          </p>
        )}
      </div>
    );
  },
);
