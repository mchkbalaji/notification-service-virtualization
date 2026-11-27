import React, { useRef, useEffect } from 'react';

/**
 * 6-Digit IndusInd Security OTP Input
 * Features:
 * - 6 separate digit boxes with auto-focus and auto-advance
 * - Paste support for 6-digit strings
 * - Backspace / delete handles focus retreat
 * - Left/Right arrow key navigation
 * - Accessible aria-labels and numerical inputmode
 */
export default function OtpInput({
  value = '',
  onChange,
  disabled = false,
  hasError = false,
  length = 6
}) {
  const inputsRef = useRef([]);

  // Split string value into array of single characters
  const digits = Array.from({ length }, (_, i) => value[i] || '');

  // Auto-focus the first empty digit or the first box on mount
  useEffect(() => {
    if (!disabled && inputsRef.current[0]) {
      const firstEmptyIndex = digits.findIndex(d => !d);
      const targetIndex = firstEmptyIndex === -1 ? length - 1 : firstEmptyIndex;
      inputsRef.current[targetIndex]?.focus();
    }
  }, []);

  const handleChange = (e, index) => {
    const rawVal = e.target.value;
    // Extract only digits
    const cleanDigits = rawVal.replace(/\D/g, '');

    if (!cleanDigits) {
      // Clear current digit
      const nextArr = [...digits];
      nextArr[index] = '';
      onChange(nextArr.join(''));
      return;
    }

    if (cleanDigits.length > 1) {
      // User typed or autofilled multiple digits into one field
      handlePasteData(cleanDigits, index);
      return;
    }

    // Single digit entry
    const nextArr = [...digits];
    nextArr[index] = cleanDigits;
    const combined = nextArr.join('');
    onChange(combined);

    // Auto-advance to next box if not the last
    if (index < length - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        // Current box already empty, go back and clear previous
        inputsRef.current[index - 1]?.focus();
        const nextArr = [...digits];
        nextArr[index - 1] = '';
        onChange(nextArr.join(''));
        e.preventDefault();
      } else {
        const nextArr = [...digits];
        nextArr[index] = '';
        onChange(nextArr.join(''));
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputsRef.current[index - 1]?.focus();
      e.preventDefault();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputsRef.current[index + 1]?.focus();
      e.preventDefault();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text');
    handlePasteData(pasted, 0);
  };

  const handlePasteData = (pastedData, startIndex = 0) => {
    const cleanDigits = pastedData.replace(/\D/g, '').slice(0, length);
    if (!cleanDigits) return;

    const nextArr = [...digits];
    for (let i = 0; i < cleanDigits.length; i++) {
      if (startIndex + i < length) {
        nextArr[startIndex + i] = cleanDigits[i];
      }
    }
    const combined = nextArr.join('');
    onChange(combined);

    // Focus on the next available empty box or the last box
    const nextIndex = Math.min(startIndex + cleanDigits.length, length - 1);
    inputsRef.current[nextIndex]?.focus();
  };

  return (
    <div 
      className="flex items-center justify-between gap-2 sm:gap-3 w-full"
      role="group"
      aria-label="One-Time Password 6-Digit Code"
    >
      {Array.from({ length }).map((_, index) => {
        const digit = digits[index];
        const isFilled = Boolean(digit);

        return (
          <input
            key={index}
            ref={(el) => (inputsRef.current[index] = el)}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={length} // Allow paste of full code
            value={digit}
            disabled={disabled}
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            aria-label={`Digit ${index + 1} of ${length}`}
            onChange={(e) => handleChange(e, index)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            onPaste={handlePaste}
            className={`
              w-11 h-14 sm:w-13 sm:h-16 text-center text-xl sm:text-2xl font-mono font-black rounded-xl border-2 transition-all duration-150
              ${hasError 
                ? 'border-red-400 bg-red-50 text-red-900 focus:border-red-600 focus:ring-2 focus:ring-red-200' 
                : isFilled
                  ? 'border-[#85142a] bg-[#85142a]/5 text-[#500a18] shadow-xs'
                  : 'border-slate-300 bg-white text-slate-900 hover:border-slate-400 focus:border-[#85142a] focus:ring-2 focus:ring-[#85142a]/20'
              }
              focus:outline-none disabled:bg-slate-100 disabled:opacity-50
            `}
          />
        );
      })}
    </div>
  );
}
