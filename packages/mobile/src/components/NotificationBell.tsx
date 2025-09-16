import React, { useState, useCallback } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useNotifications } from '@/hooks/useNotifications'
import { useTheme } from '@/contexts/ThemeContext'
import { Icon } from './Icon'

export const NotificationBell: React.FC = () => {
  const [scale] = useState(new Animated.Value(1))
  const { unreadCount } = useNotifications()
  const { theme } = useTheme()
  const navigation = useNavigation()

  const handlePress = useCallback(() => {
    // Animate the bell
    Animated.sequence([
      Animated.timing(scale, {
        toValue: 0.8,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1.2,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start()

    navigation.navigate('Notifications' as never)
  }, [scale, navigation])

  const hasUnread = unreadCount > 0

  return (
    <TouchableOpacity onPress={handlePress} style={styles.container}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <Icon
          name={hasUnread ? 'bell-ring' : 'bell'}
          size={24}
          color={theme.colors.text}
        />
      </Animated.View>
      
      {hasUnread && (
        <View
          style={[
            styles.badge,
            { backgroundColor: theme.colors.error }
          ]}
        >
          <Text style={styles.badgeText}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    padding: 8,
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
})