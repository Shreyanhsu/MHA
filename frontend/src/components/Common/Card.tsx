import React from 'react';

interface CardProps {
  className?: string;
  children: React.ReactNode;
  onClick?: () => void;
  hoverable?: boolean;
}

export const Card: React.FC<CardProps> = ({
  className = '',
  children,
  onClick,
  hoverable = false,
}) => {
  const hoverClass = hoverable ? 'hover:shadow-lg hover:-translate-y-1 cursor-pointer' : '';
  
  return (
    <div
      onClick={onClick}
      className={`
        bg-white
        rounded-lg
        border border-gray-200
        shadow-sm
        p-6
        transition-all duration-300
        ${hoverClass}
        ${className}
      `}
    >
      {children}
    </div>
  );
};
