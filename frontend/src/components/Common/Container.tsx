import React from 'react';

interface ContainerProps {
  className?: string;
  children: React.ReactNode;
}

export const Container: React.FC<ContainerProps> = ({
  className = '',
  children,
}) => {
  return (
    <div className={`
      w-full
      max-w-7xl
      mx-auto
      px-4 sm:px-8 lg:px-10
      ${className}
    `}>
      {children}
    </div>
  );
};
