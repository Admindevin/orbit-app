import React, { useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert
} from 'react-native'
import { usePosts } from '@/hooks/usePosts'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/contexts/ThemeContext'
import { Icon } from './Icon'
import { Modal } from './Modal'
import { Button } from './Button'

interface RepostButtonProps {
  postId: string
  repostCount: number
  isReposted: boolean
  onRepost?: () => void
  size?: 'sm' | 'md' | 'lg'
}

export const RepostButton: React.FC<RepostButtonProps> = ({
  postId,
  repostCount,
  isReposted,
  onRepost,
  size = 'md'
}) => {
  const [modalVisible, setModalVisible] = useState(false)
  const [loading, setLoading] = useState(false)
  
  const { repostPost, unrepostPost } = usePosts()
  const { user } = useAuth()
  const { theme } = useTheme()

  const handlePress = () => {
    if (!user) {
      // Navigate to login
      return
    }

    if (isReposted) {
      handleUnrepost()
    } else {
      setModalVisible(true)
    }
  }

  const handleRepost = async () => {
    setLoading(true)
    try {
      await repostPost(postId)
      setModalVisible(false)
      onRepost?.()
    } catch (error) {
      console.error('Failed to repost:', error)
      Alert.alert('Error', 'Failed to repost')
    } finally {
      setLoading(false)
    }
  }

  const handleUnrepost = async () => {
    setLoading(true)
    try {
      await unrepostPost(postId)
      onRepost?.()
    } catch (error) {
      console.error('Failed to unrepost:', error)
      Alert.alert('Error', 'Failed to remove repost')
    } finally {
      setLoading(false)
    }
  }

  const handleQuoteRepost = () => {
    setModalVisible(false)
    // Navigate to create post screen with quote
  }

  const getIconSize = () => {
    switch (size) {
      case 'sm': return 16
      case 'md': return 20
      case 'lg': return 24
      default: return 20
    }
  }

  const getTextSize = () => {
    switch (size) {
      case 'sm': return 12
      case 'md': return 14
      case 'lg': return 16
      default: return 14
    }
  }

  return (
    <>
      <TouchableOpacity
        style={[styles.container, isReposted && styles.reposted]}
        onPress={handlePress}
        disabled={loading}
      >
        <Icon
          name="repeat"
          size={getIconSize()}
          color={isReposted ? theme.colors.success : theme.colors.textSecondary}
        />
        {repostCount > 0 && (
          <Text
            style={[
              styles.count,
              { 
                color: isReposted ? theme.colors.success : theme.colors.textSecondary,
                fontSize: getTextSize()
              }
            ]}
          >
            {repostCount}
          </Text>
        )}
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title="Repost this post?"
      >
        <View style={styles.modalContent}>
          <Text style={[styles.modalText, { color: theme.colors.text }]}>
            How would you like to repost this?
          </Text>
          
          <View style={styles.modalButtons}>
            <Button
              title="Repost"
              onPress={handleRepost}
              loading={loading}
              variant="outline"
              style={styles.modalButton}
            />
            
            <Button
              title="Quote Post"
              onPress={handleQuoteRepost}
              loading={loading}
              style={styles.modalButton}
            />
          </View>
        </View>
      </Modal>
    </>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    gap: 4,
  },
  reposted: {
    // Additional styles for reposted state
  },
  count: {
    fontWeight: '500',
    minWidth: 20,
    textAlign: 'center',
  },
  modalContent: {
    gap: 16,
  },
  modalText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 8,
  },
  modalButtons: {
    gap: 12,
  },
  modalButton: {
    flex: 1,
  },
})