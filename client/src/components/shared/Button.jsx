import { forwardRef } from 'react';

const variants = {
  primary: 'bg-amber-500 text-zinc-950 hover:bg-amber-400 border border-transparent',
  secondary: 'bg-zinc-800 text-zinc-100 hover:bg-zinc-700 border border-zinc-700',
  ghost: 'bg-transparent text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800 border border-transparent',
  danger: 'bg-rose-600/10 text-rose-500 hover:bg-rose-600/20 border border-transparent hover:border-rose-600/30'
};

const sizes = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base'
};

export const Button = forwardRef(({ 
  children, 
  variant = 'primary', 
  size = 'md', 
  className = '', 
  type = 'button',
  disabled,
  ...props 
}, ref) => {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      className={`
        inline-flex items-center justify-center font-medium rounded-full
        transition-all duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]
        active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none
        ${variants[variant]}
        ${sizes[size]}
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
});

Button.displayName = 'Button';
