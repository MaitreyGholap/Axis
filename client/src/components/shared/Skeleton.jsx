export const Skeleton = ({ className = '', shape = 'rect' }) => {
  return (
    <div 
      className={`
        relative overflow-hidden bg-zinc-800/50 
        ${shape === 'circle' ? 'rounded-full' : 'rounded-lg'} 
        ${className}
      `}
    >
      <div 
        className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-zinc-700/20 to-transparent animate-[shimmer_1.5s_infinite]" 
        style={{
          animationName: 'shimmer',
          animationDuration: '1.5s',
          animationIterationCount: 'infinite',
          animationTimingFunction: 'linear'
        }}
      />
      <style>{`
        @keyframes shimmer {
          100% {
            transform: translateX(100%);
          }
        }
      `}</style>
    </div>
  );
};
