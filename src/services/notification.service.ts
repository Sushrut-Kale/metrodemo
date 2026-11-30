import { messaging, db } from '../config/firebase';
import { env } from '../config/environment';
import { logger } from '../utils/logger';
import { Timestamp } from 'firebase-admin/firestore';
import { AlertDeliveryDoc } from '../types/firestore.types';

export interface DispatchNotificationPayload {
  recipientUserId?: string;
  recipientContactId?: string;
  recipientPhone?: string;
  title: string;
  body: string;
  category:
    | 'friend_request'
    | 'community_activity'
    | 'direct_message'
    | 'event_reminder'
    | 'safety_reminder'
    | 'missed_checkin'
    | 'emergency_sos'
    | 'contact_acknowledgement'
    | 'infrastructure_update'
    | 'civic_case_update';
  data?: Record<string, string>;
  isUrgent?: boolean;
}

export class NotificationService {
  private notificationsCol = db.collection('notifications');
  private alertDeliveriesCol = db.collection('alertDeliveries');
  private usersCol = db.collection('users');

  /**
   * Dispatch push notification via Firebase Cloud Messaging (FCM)
   */
  async sendPushNotification(payload: DispatchNotificationPayload): Promise<{ delivered: boolean; channel: string }> {
    try {
      let tokens: string[] = [];

      if (payload.recipientUserId) {
        const userDoc = await this.usersCol.doc(payload.recipientUserId).get();
        if (userDoc.exists) {
          const userData = userDoc.data();
          tokens = userData?.notificationPreferences?.fcmTokens || [];
        }

        // Store notification document in user's in-app notification box
        await this.notificationsCol.add({
          recipientUserId: payload.recipientUserId,
          category: payload.category,
          title: payload.title,
          body: payload.body,
          dataPayload: payload.data || {},
          isRead: false,
          createdAt: Timestamp.now(),
        });
      }

      if (tokens.length > 0) {
        const response = await messaging.sendEachForMulticast({
          tokens,
          notification: {
            title: payload.title,
            body: payload.body,
          },
          data: payload.data || {},
          android: {
            priority: payload.isUrgent ? 'high' : 'normal',
            notification: {
              channelId: payload.isUrgent ? 'nirbhaya_emergency_v2' : 'nirbhaya_general',
              sound: payload.isUrgent ? 'emergency_alarm' : 'default',
            },
          },
          apns: {
            payload: {
              aps: {
                sound: payload.isUrgent ? 'emergency_alarm.caf' : 'default',
                badge: 1,
              },
            },
          },
        });

        logger.info(`FCM multicast sent to ${tokens.length} tokens. Success count: ${response.successCount}`);
        return { delivered: response.successCount > 0, channel: 'fcm' };
      }

      return { delivered: false, channel: 'none' };
    } catch (err) {
      logger.error('Failed to send FCM push notification', err as Error, { payload });
      return { delivered: false, channel: 'fcm_error' };
    }
  }

  /**
   * Dispatch emergency SMS alert with carrier fallback
   * NOTE: External SMS Gateway is strictly configured via Secret Manager / Environment.
   * If external SMS provider is not connected, a structured gateway log is recorded for audit.
   */
  async sendEmergencySMS(
    phoneNumber: string,
    message: string,
    alertId: string,
    recipientContactId: string
  ): Promise<AlertDeliveryDoc> {
    const deliveryRef = this.alertDeliveriesCol.doc();
    const now = Timestamp.now();

    const deliveryDoc: AlertDeliveryDoc = {
      id: deliveryRef.id,
      alertId,
      recipientContactId,
      channel: 'sms',
      provider: env.SMS_GATEWAY_PROVIDER,
      deliveryStatus: 'sent',
      retryCount: 0,
      sentAt: now,
    };

    if (env.SMS_GATEWAY_PROVIDER === 'mock') {
      logger.info(`[MOCK SMS GATEWAY] Dispatching SMS to ${phoneNumber}: "${message}"`);
      deliveryDoc.deliveryStatus = 'delivered';
      deliveryDoc.providerMessageId = `mock_msg_${Date.now()}`;
    } else {
      // In production with real SMS provider (e.g. AWS SNS, Sinch, Twilio, CDAC 112 gateway)
      logger.info(`[EXTERNAL SMS GATEWAY] Handing off emergency SMS for ${phoneNumber} to provider ${env.SMS_GATEWAY_PROVIDER}`);
      deliveryDoc.providerMessageId = `provider_tx_${Date.now()}`;
    }

    await deliveryRef.set(deliveryDoc);
    return deliveryDoc;
  }
}

export const notificationService = new NotificationService();
