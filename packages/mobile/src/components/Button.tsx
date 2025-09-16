import React from 'react'
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle
} from 'react-native'
import { useTheme } from '@/contexts/ThemeContext'

interface ButtonProps {
  title: string
  onPress: () => void
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  disabled?: boolean
  icon?: React.ReactNode
  style?: ViewStyle
  textStyle?: TextStyle
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  style,
  textStyle
}) => {
  const { theme } = useTheme()
  
  const isDisabled = disabled || loading
  
  const getVariantStyles = (): ViewStyle => {
    switch (variant) {
      case 'primary':
        return {
          backgroundColor: isDisabled ? theme.colors.primaryDisabled : theme.colors.primary,
        }
      case 'secondary':
        return {
          backgroundColor: isDisabled ? theme.colors.secondaryDisabled : theme.colors.secondary,
        }
      case 'outline':
        return {
          backgroundColor: 'transparent',
          borderWidth: 1,
          borderColor: isDisabled ? theme.colors.borderDisabled : theme.colors.primary,
        }
      case 'ghost':
        return {
          backgroundColor: 'transparent',
        }
      case 'danger':
        return {
          backgroundColor: isDisabled ? theme.colors.errorDisabled : theme.colors.error,
        }
      default:
        return {}
    }
  }
  
  const getSizeStyles = (): ViewStyle => {
    switch (size) {
      case 'sm':
        return {
          height: 32,
          paddingHorizontal: 12,
        }
      case 'md':
        return {
          height: 44,
          paddingHorizontal: 16,
        }
      case 'lg':
        return {
          height: 52,
          paddingHorizontal: 20,
        }
      default:
        return {}
    }
  }
  
  const getTextColor = (): TextStyle => {
    switch (variant) {
      case 'primary':
      case 'danger':
        return { color: theme.colors.onPrimary }
      case 'secondary':
        return { color: theme.colors.onSecondary }
      case 'outline':
      case 'ghost':
        return { 
          color: isDisabled ? theme.colors.textDisabled : theme.colors.primary 
        }
      default:
        return { color: theme.colors.text }
    }
  }
  
  const getTextSize = (): TextStyle => {
    switch (size) {
      case 'sm':
        return { fontSize: 12 }
      case 'md':
        return { fontSize: 14 }
      case 'lg':
        return { fontSize: 16 }
      default:
        return { fontSize: 14 }
    }
  }

  return (
    <TouchableOpacity
      style={[
        styles.button,
        getVariantStyles(),
        getSizeStyles(),
        isDisabled && styles.disabled,
        style
      ]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.7}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={getTextColor().color}
          style={styles.loader}
        />
      ) : (
        <>
          {icon && <View style={styles.icon}>{icon}</View>}
          <Text
            style={[
              styles.text,
              getTextColor(),
              getTextSize(),
              icon && styles.textWithIcon,
              textStyle
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    minWidth: 64,
  },
  disabled: {
    opacity: 0.6,
  },
  text: {
    fontWeight: '600',
    textAlign: 'center',
  },
  textWithIcon: {
    marginLeft: 8,
  },
  icon: {
    marginRight: 4,
  },
  loader: {
    marginRight: 8,
  },
})