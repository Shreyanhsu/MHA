import toast from "react-hot-toast";

/**
 * Standardized toast configuration and utilities
 * Ensures consistent styling and behavior across the app
 */

const TOAST_DURATION = 3000; // 3 seconds

const toastConfig = {
  success: {
    duration: TOAST_DURATION,
    style: {
      background: "#10b981",
      color: "#fff",
      fontWeight: "500",
    },
    iconTheme: {
      primary: "#fff",
      secondary: "#10b981",
    },
  },
  error: {
    duration: TOAST_DURATION,
    style: {
      background: "#ef4444",
      color: "#fff",
      fontWeight: "500",
    },
    iconTheme: {
      primary: "#fff",
      secondary: "#ef4444",
    },
  },
  info: {
    duration: TOAST_DURATION,
    style: {
      background: "#3b82f6",
      color: "#fff",
      fontWeight: "500",
    },
    icon: "ℹ️",
  },
  loading: {
    style: {
      background: "#6b7280",
      color: "#fff",
      fontWeight: "500",
    },
  },
};

/**
 * Show success toast
 */
export const showSuccess = (message: string) => {
  toast.success(message, toastConfig.success);
};

/**
 * Show error toast
 */
export const showError = (message: string) => {
  toast.error(message, toastConfig.error);
};

/**
 * Show info toast
 */
export const showInfo = (message: string) => {
  toast(message, toastConfig.info);
};

/**
 * Show loading toast (returns toast ID for dismissal)
 */
export const showLoading = (message: string) => {
  return toast.loading(message, toastConfig.loading);
};

/**
 * Dismiss a specific toast
 */
export const dismissToast = (toastId: string) => {
  toast.dismiss(toastId);
};

/**
 * Dismiss all toasts
 */
export const dismissAllToasts = () => {
  toast.dismiss();
};

/**
 * Promise-based toast for async operations
 */
export const showPromise = <T,>(
  promise: Promise<T>,
  messages: {
    loading: string;
    success: string;
    error: string;
  }
) => {
  return toast.promise(
    promise,
    {
      loading: messages.loading,
      success: messages.success,
      error: messages.error,
    },
    {
      success: toastConfig.success,
      error: toastConfig.error,
      loading: toastConfig.loading,
    }
  );
};
