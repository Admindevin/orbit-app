import React from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Platform
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useTheme } from '@/contexts/ThemeContext'
import { Icon } from './Icon'

interface NavbarProps {
  title?: string
  showBackButton?: boolean
  rightContent?: React.ReactNode
  onBackPress?: () => void
  transparent?: boolean
  backgroundColor?: string
}

export const Navbar: React.FC<NavbarProps> = ({
  title,
  showBackButton = false,
  rightContent,
  onBackPress,
  transparent = false,
  backgroundColor
}) => {
  const navigation = useNavigation()
  const { theme } = useTheme()

  const handleBackPress = () => {
    if (onBackPress) {
      onBackPress()
    } else {
      navigation.goBack()
    }
  }

  return (
    <>
      <StatusBar
        barStyle={theme.dark ? 'light-content' : 'dark-content'}
        backgroundColor={transparent ? 'transparent' : backgroundColor || theme.colors.surface}
        translucent={transparent}
      />
      
      <View
        style={[
          styles.container,
          {
            backgroundColor: transparent ? 'transparent' : backgroundColor || theme.colors.surface,
            paddingTop: transparent ? 0 : Platform.OS === 'ios' ? 44 : StatusBar.currentHeight,
          }
        ]}
      >
        <View style={styles.content}>
          <View style={styles.left}>
            {showBackButton && (
              <TouchableOpacity
                onPress={handleBackPress}
                style={styles.backButton}
                hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
              >
                <Icon
                  name="arrow-left"
                  size={24}
                  color={theme.colors.text}
                />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.center}>
            {title && (
              <Text
                style={[styles.title, { color: theme.colors.text }]}
                numberOfLines={1}
              >
                {title}
              </Text>
            )}
          </View>

          <View style={styles.right}>
            {rightContent}
          </View>
        </View>
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 56,
    paddingHorizontal: 16,
  },
  left: {
    minWidth: 40,
    alignItems: 'flex-start',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 8,
  },
  right: {
    minWidth: 40,
    alignItems: 'flex-end',
  },
  backButton: {
    padding: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
})