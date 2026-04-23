import React from 'react';
import { View, ViewProps } from 'react-native';

interface CardProps extends ViewProps {
  children: React.ReactNode;
  className?: string;
}

export default function Card({ children, className = '', ...props }: CardProps) {
  const baseClasses = 'bg-white rounded-xl p-4 shadow-sm';
  const combinedClassName = className ? `${baseClasses} ${className}` : baseClasses;
  
  return (
    <View
      className={combinedClassName}
      {...props}
    >
      {children}
    </View>
  );
}
