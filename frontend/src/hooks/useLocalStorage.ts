import { useState, useEffect } from 'react';

interface UseLocalStorageReturn<T> {
  data: T | null;
  saveData: (data: T) => void;
  clearData: () => void;
  isLoading: boolean;
}

export const useLocalStorage = <T,>(
  key: string,
  initialValue?: T
): UseLocalStorageReturn<T> => {
  const [data, setData] = useState<T | null>(initialValue || null);
  const [isLoading, setIsLoading] = useState(true);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const item = window.localStorage.getItem(key);
      if (item) {
        setData(JSON.parse(item));
      }
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error);
    } finally {
      setIsLoading(false);
    }
  }, [key]);

  const saveData = (newData: T) => {
    try {
      window.localStorage.setItem(key, JSON.stringify(newData));
      setData(newData);
    } catch (error) {
      console.error(`Error saving to localStorage key "${key}":`, error);
    }
  };

  const clearData = () => {
    try {
      window.localStorage.removeItem(key);
      setData(null);
    } catch (error) {
      console.error(`Error clearing localStorage key "${key}":`, error);
    }
  };

  return { data, saveData, clearData, isLoading };
};
