import React from 'react';
import { classNames } from '@/utils/classNames';

interface BadgeProps {
  label: string;
  color?: 'teal' | 'blue' | 'purple' | 'green' | 'orange';
  onClick?: () => void;
  isSelected?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  color = 'teal',
  onClick,
  isSelected = false,
}) => {
  const colorMap = {
    teal: {
      bg: 'bg-teal-100',
      text: 'text-teal-700',
      border: 'border-teal-300',
      activeBg: 'bg-teal-600',
      activeText: 'text-white',
    },
    blue: {
      bg: 'bg-blue-100',
      text: 'text-blue-700',
      border: 'border-blue-300',
      activeBg: 'bg-blue-500',
      activeText: 'text-white',
    },
    purple: {
      bg: 'bg-purple-100',
      text: 'text-purple-700',
      border: 'border-purple-300',
      activeBg: 'bg-purple-600',
      activeText: 'text-white',
    },
    green: {
      bg: 'bg-green-100',
      text: 'text-green-700',
      border: 'border-green-300',
      activeBg: 'bg-green-600',
      activeText: 'text-white',
    },
    orange: {
      bg: 'bg-orange-100',
      text: 'text-orange-700',
      border: 'border-orange-300',
      activeBg: 'bg-orange-500',
      activeText: 'text-white',
    },
  };

  const colors = colorMap[color];
  const isActive = isSelected;

  return (
    <button
      onClick={onClick}
      className={classNames(
        'px-4 py-2 rounded-full text-sm font-medium border',
        'transition-all duration-300 cursor-pointer',
        isActive ? `${colors.activeBg} ${colors.activeText}` : `${colors.bg} ${colors.text} border-current`
      )}
    >
      {label}
    </button>
  );
};
