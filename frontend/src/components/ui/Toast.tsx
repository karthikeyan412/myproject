import React, { createContext, useContext, useState } from 'react';
import { AlertTriangle, CheckCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = (message: string, type: ToastType) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);

    // Auto-remove toast after 4 seconds
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const success = (message: string) => addToast(message, 'success');
  const error = (message: string) => addToast(message, 'error');
  const info = (message: string) => addToast(message, 'info');

  return (
    <ToastContext.Provider value={{ success, error, info }}>
      {children}
      {/* Toast container floating viewport */}
      <div className="fixed top-4 right-4 z-50 flex flex-col space-y-2 max-w-sm w-full pointer-events-none">
        {toasts.map((toast) => {
          const typeStyles = {
            success: 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/80 dark:border-emerald-800/80 dark:text-emerald-100',
            error: 'bg-red-50 border-red-200 text-red-800 dark:bg-red-950/80 dark:border-red-800/80 dark:text-red-100',
            info: 'bg-slate-50 border-slate-200 text-slate-800 dark:bg-slate-900/80 dark:border-slate-800/80 dark:text-slate-100',
          };

          const icons = {
            success: <CheckCircle className="h-5 w-5 text-emerald-500" />,
            error: <AlertTriangle className="h-5 w-5 text-red-500" />,
            info: <Info className="h-5 w-5 text-slate-500" />,
          };

          return (
            <div
              key={toast.id}
              className={`flex items-start space-x-3 p-4 border rounded-xl shadow-lg backdrop-blur-xl pointer-events-auto animate-fade-in transition-all duration-300 ${typeStyles[toast.type]}`}
            >
              <div className="flex-shrink-0">{icons[toast.type]}</div>
              <div className="flex-1 text-sm font-medium leading-5">{toast.message}</div>
              <button
                onClick={() => removeToast(toast.id)}
                className="flex-shrink-0 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider');
  return context;
};
