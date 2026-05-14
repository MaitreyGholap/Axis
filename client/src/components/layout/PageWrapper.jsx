import { motion } from 'framer-motion';

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05
    }
  }
};

export const PageWrapper = ({ children, className = '' }) => {
  return (
    <motion.main
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className={`flex-1 overflow-y-auto p-6 md:p-8 max-w-[1400px] mx-auto w-full ${className}`}
    >
      {children}
    </motion.main>
  );
};

// Use this to wrap individual animated sections inside the page
export const PageSection = ({ children, className = '' }) => {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20 },
        show: { 
          opacity: 1, 
          y: 0,
          transition: { type: 'spring', stiffness: 300, damping: 24 }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};
