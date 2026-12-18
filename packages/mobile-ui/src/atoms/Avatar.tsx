import React from 'react';
import { View, Image, ViewProps } from 'react-native';
import { AppText } from './AppText';

export interface AvatarProps extends ViewProps {
  src?: string;
  fallback?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  fallback,
  size = 'md',
  className = '',
  ...props
}) => {
  let sizeStyles = '';
  let textStyles = '';
  
  switch (size) {
    case 'sm': 
      sizeStyles = 'w-8 h-8'; 
      textStyles = 'text-caption';
      break;
    case 'lg': 
      sizeStyles = 'w-12 h-12'; 
      textStyles = 'text-h4';
      break;
    case 'xl': 
      sizeStyles = 'w-16 h-16'; 
      textStyles = 'text-2xl';
      break;
    case 'md':
    default: 
      sizeStyles = 'w-10 h-10'; 
      textStyles = 'text-body-lg';
      break;
  }

  const baseContainer = `rounded-full overflow-hidden bg-muted items-center justify-center ${sizeStyles} ${className}`;

  if (src) {
    return (
      <View className={baseContainer} {...props}>
        <Image source={{ uri: src }} className="w-full h-full" />
      </View>
    );
  }

  return (
    <View className={baseContainer} {...props}>
      <AppText className={`${textStyles} font-semibold text-muted-foreground uppercase`}>
        {fallback ? fallback.substring(0, 2) : '?'}
      </AppText>
    </View>
  );
};
