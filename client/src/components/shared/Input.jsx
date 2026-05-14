import { forwardRef } from 'react';

export const Input = forwardRef(({ 
  label, 
  error, 
  helperText, 
  id,
  className = '',
  ...props 
}, ref) => {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="text-sm text-zinc-300 font-medium">
          {label}
        </label>
      )}
      
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          className={`
            w-full bg-zinc-900 border text-zinc-100 text-sm rounded-lg px-4 py-2.5
            transition-all duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]
            focus:outline-none focus:ring-2 focus:ring-amber-500/50
            disabled:opacity-50 disabled:cursor-not-allowed
            ${error ? 'border-rose-500 focus:border-rose-500' : 'border-zinc-700/50 focus:border-amber-500'}
          `}
          {...props}
        />
      </div>
      
      {(error || helperText) && (
        <p className={`text-xs ${error ? 'text-rose-500' : 'text-zinc-500'}`}>
          {error || helperText}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';
