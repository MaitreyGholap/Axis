import { useContext } from 'react';
import { AuthContext } from '../context/auth-context';
import { roleCan } from '../services/permissions';

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (context === undefined || context === null) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return { ...context, can: (action) => roleCan(context.user?.role, action) };
};
