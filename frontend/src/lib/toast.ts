import { toast as hotToast } from 'react-hot-toast';

/**
 * Toast notification wrapper
 * Uses react-hot-toast for user feedback
 */
export const toast = {
  success: (message: string) => {
    hotToast.success(message, {
      duration: 3000,
      position: 'top-right',
    });
  },

  error: (message: string) => {
    hotToast.error(message, {
      duration: 4000,
      position: 'top-right',
    });
  },

  loading: (message: string) => {
    return hotToast.loading(message, {
      position: 'top-right',
    });
  },

  dismiss: (toastId: string) => {
    hotToast.dismiss(toastId);
  },
};
