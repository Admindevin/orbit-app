import { useEffect, useRef } from 'react';

export interface PushNotificationOptions {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  image?: string;
  tag?: string;
  data?: any;
  requireInteraction?: boolean;
  silent?: boolean;
  vibrate?: number[];
}

export interface PushPermissionState {
  granted: boolean;
  denied: boolean;
  default: boolean;
}

class PushNotificationService {
  private permission: NotificationPermission = 'default';
  private isSupported: boolean = false;

  constructor() {
    this.isSupported = 'Notification' in window;
    this.permission = this.isSupported ? Notification.permission : 'denied';
  }

  public async requestPermission(): Promise<NotificationPermission> {
    if (!this.isSupported) {
      throw new Error('Notifications are not supported in this browser');
    }

    try {
      this.permission = await Notification.requestPermission();
      return this.permission;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      throw error;
    }
  }

  public getPermissionState(): PushPermissionState {
    return {
      granted: this.permission === 'granted',
      denied: this.permission === 'denied',
      default: this.permission === 'default',
    };
  }

  public showNotification(options: PushNotificationOptions): Notification | null {
    if (!this.isSupported || this.permission !== 'granted') {
      return null;
    }

    try {
      const notification = new Notification(options.title, {
        body: options.body,
        icon: options.icon,
        badge: options.badge,
        image: options.image,
        tag: options.tag,
        data: options.data,
        requireInteraction: options.requireInteraction,
        silent: options.silent,
        vibrate: options.vibrate,
      });

      return notification;
    } catch (error) {
      console.error('Error showing notification:', error);
      return null;
    }
  }

  public closeAllNotifications(): void {
    if ('serviceWorker' in navigator && 'getNotifications' in navigator.serviceWorker) {
      navigator.serviceWorker.getNotifications().then(notifications => {
        notifications.forEach(notification => notification.close());
      });
    }
  }

  public setupServiceWorker(swPath: string = '/sw.js'): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!('serviceWorker' in navigator)) {
        reject(new Error('Service workers are not supported'));
        return;
      }

      navigator.serviceWorker
        .register(swPath)
        .then(registration => {
          console.log('Service Worker registered successfully');
          resolve();
        })
        .catch(error => {
          console.error('Service Worker registration failed:', error);
          reject(error);
        });
    });
  }

  public async subscribeToPush(
    vapidPublicKey: string,
    serviceWorkerRegistration?: ServiceWorkerRegistration
  ): Promise<PushSubscription | null> {
    if (!('PushManager' in window)) {
      throw new Error('Push messaging is not supported');
    }

    let registration = serviceWorkerRegistration;
    if (!registration) {
      registration = await navigator.serviceWorker.ready;
    }

    try {
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(vapidPublicKey),
      });

      return subscription;
    } catch (error) {
      console.error('Error subscribing to push:', error);
      throw error;
    }
  }

  public async unsubscribeFromPush(): Promise<boolean> {
    if (!('PushManager' in window)) {
      return false;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      
      if (subscription) {
        await subscription.unsubscribe();
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error unsubscribing from push:', error);
      return false;
    }
  }

  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }

    return outputArray;
  }
}

// Create a singleton instance
export const pushNotificationService = new PushNotificationService();

// React hook for push notifications
export function usePushNotifications(
  onNotificationClick?: (notification: Notification) => void,
  onNotificationShow?: (notification: Notification) => void
) {
  const serviceRef = useRef(pushNotificationService);

  useEffect(() => {
    const service = serviceRef.current;

    const handleNotificationClick = (event: Event) => {
      const notificationEvent = event as NotificationEvent;
      if (onNotificationClick && notificationEvent.notification) {
        onNotificationClick(notificationEvent.notification);
      }
    };

    const handleNotificationShow = (event: Event) => {
      const notificationEvent = event as NotificationEvent;
      if (onNotificationShow && notificationEvent.notification) {
        onNotificationShow(notificationEvent.notification);
      }
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('notificationclick', handleNotificationClick);
      navigator.serviceWorker.addEventListener('notificationshow', handleNotificationShow);
    }

    return () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('notificationclick', handleNotificationClick);
        navigator.serviceWorker.removeEventListener('notificationshow', handleNotificationShow);
      }
    };
  }, [onNotificationClick, onNotificationShow]);

  return serviceRef.current;
}

export default pushNotificationService;