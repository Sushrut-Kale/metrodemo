import { Timestamp } from 'firebase-admin/firestore';
import { Request } from 'express';

// ============================================================================
// MODULE A: USER & AUTHENTICATION TYPES
// ============================================================================

export type UserRole = 'user' | 'verified_user' | 'moderator' | 'civic_admin' | 'system_admin';

export type AccountStatus = 'active' | 'suspended' | 'deactivated' | 'pending_deletion';

export type VerificationStatus = 'unverified' | 'pending' | 'verified_individual' | 'verified_institution' | 'rejected';

export type PreferredLanguage = 'en' | 'hi' | 'mr';

export type PrivacyPreset =
  | 'friends_first'
  | 'family_emergency_only'
  | 'private_outing'
  | 'party_mode'
  | 'travel_mode'
  | 'campus_mode'
  | 'custom';

export interface UserPrivacySettings {
  preset: PrivacyPreset;
  allowLocationSharingDuringActiveSOS: boolean;
  allowLocationSharingDuringAmberAlert: boolean;
  allowAnonymousPosting: boolean;
  profileVisibility: 'public' | 'contacts_only' | 'private';
  showLastActiveStatus: boolean;
  autoEscalationDelayMinutes: number; // e.g. 5 minutes before AMBER escalates
  requireExplicitConfirmationForCheckins: boolean;
}

export interface UserNotificationPreferences {
  pushEnabled: boolean;
  smsEmergencyFallback: boolean;
  voiceEmergencyFallback: boolean;
  communityMentions: boolean;
  chatMessages: boolean;
  missedCheckinAlerts: boolean;
  emergencySosAlerts: boolean;
  civicUpdates: boolean;
}

export interface UserProfile {
  userId: string;
  fullName: string;
  username: string;
  email: string | null;
  phoneNumber: string | null;
  profileImage: string | null;
  preferredLanguage: PreferredLanguage;
  accountStatus: AccountStatus;
  verificationStatus: VerificationStatus;
  roles: UserRole[];
  blockedUserIds: string[];
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
  lastLoginAt: Timestamp | string | null;
  privacySettings: UserPrivacySettings;
  notificationPreferences: UserNotificationPreferences;
}

export interface UserReport {
  reportId: string;
  reporterUserId: string;
  reportedUserId: string;
  reason: 'harassment' | 'spam' | 'impersonation' | 'inappropriate_content' | 'other';
  description?: string;
  evidenceUrls?: string[];
  status: 'pending_review' | 'resolved' | 'dismissed';
  createdAt: Timestamp | string;
  resolvedAt?: Timestamp | string | null;
  resolvedBy?: string | null;
}

// ============================================================================
// MODULE B: COMMUNITY & SOCIAL TYPES
// ============================================================================

export interface Community {
  communityId: string;
  name: string;
  slug: string;
  description: string;
  iconImage?: string;
  bannerImage?: string;
  creatorUserId: string;
  moderatorUserIds: string[];
  rules: string[];
  memberCount: number;
  postCount: number;
  isPrivate: boolean;
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
}

export interface CommunityMember {
  memberId: string; // `${communityId}_${userId}`
  communityId: string;
  userId: string;
  role: 'member' | 'moderator' | 'admin';
  joinedAt: Timestamp | string;
}

export interface Post {
  postId: string;
  communityId: string;
  authorUserId: string; // Nullified or hashed in public response if isAnonymous is true
  authorDisplayName: string; // "Anonymous Member" if isAnonymous
  isAnonymous: boolean;
  title: string;
  content: string;
  mediaUrls: string[];
  upvotesCount: number;
  downvotesCount: number;
  karmaScore: number;
  commentCount: number;
  isPinned: boolean;
  isLocked: boolean;
  isRemoved: boolean;
  removalReason?: string;
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
}

export interface Comment {
  commentId: string;
  postId: string;
  communityId: string;
  authorUserId: string;
  authorDisplayName: string;
  isAnonymous: boolean;
  parentCommentId: string | null; // null for top-level comments
  content: string;
  upvotesCount: number;
  downvotesCount: number;
  karmaScore: number;
  isRemoved: boolean;
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
}

export interface Vote {
  voteId: string; // `${targetType}_${targetId}_${userId}`
  userId: string;
  targetId: string;
  targetType: 'post' | 'comment';
  voteType: 'up' | 'down';
  createdAt: Timestamp | string;
}

export interface Conversation {
  conversationId: string;
  type: 'direct' | 'group';
  name?: string;
  participantUserIds: string[];
  lastMessageSnippet?: string;
  lastMessageTimestamp?: Timestamp | string;
  lastMessageSenderId?: string;
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
}

export interface Message {
  messageId: string;
  conversationId: string;
  senderUserId: string;
  content: string;
  mediaUrl?: string;
  isReadBy: string[];
  createdAt: Timestamp | string;
}

// ============================================================================
// MODULE C: TRUSTED CONTACTS & PRIVACY MANAGEMENT
// ============================================================================

export interface TrustedContact {
  contactId: string;
  userId: string;
  contactName: string;
  phoneNumber: string;
  relationship: 'family' | 'friend' | 'colleague' | 'neighbour' | 'guardian' | 'other';
  isEmergencyContact: boolean;
  isPrimary: boolean;
  circleIds: string[];
  receiveSmsAlerts: boolean;
  receiveVoiceCalls: boolean;
  canViewLiveLocationOnSOS: boolean;
  canViewLiveLocationOnAmber: boolean;
  isOwnershipVerified: boolean;
  verificationOtpSentAt?: Timestamp | string;
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
}

export interface TrustedCircle {
  circleId: string;
  userId: string;
  name: string;
  description?: string;
  contactIds: string[];
  colorTag?: string;
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
}

// ============================================================================
// MODULE D & E: EMERGENCY SOS, SESSIONS & LOCATION HEARTBEATS
// ============================================================================

export type EmergencySeverity = 'GREEN' | 'AMBER' | 'RED';

export type SafetySessionStatus = 'active' | 'completed' | 'missed_checkin' | 'escalated_to_sos' | 'aborted';

export interface GeoPoint {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  altitudeMeters?: number;
  headingDegrees?: number;
  speedMps?: number;
}

export interface SafetySession {
  sessionId: string;
  userId: string;
  status: SafetySessionStatus;
  startLocation: GeoPoint;
  destinationLocation?: GeoPoint;
  destinationName?: string;
  currentLocation?: GeoPoint;
  lastHeartbeatAt: Timestamp | string;
  nextCheckinDeadline: Timestamp | string;
  checkinIntervalMinutes: number;
  batteryPercentage?: number;
  isCharging?: boolean;
  deviceConnectivityStatus: 'online' | 'weak' | 'offline';
  expectedShutdownReported: boolean;
  activeCircles: string[];
  startedAt: Timestamp | string;
  endedAt?: Timestamp | string | null;
}

export interface LocationHeartbeat {
  heartbeatId: string;
  sessionId: string;
  userId: string;
  location: GeoPoint;
  batteryPercentage?: number;
  isCharging?: boolean;
  connectivity: 'online' | 'weak' | 'offline';
  isExpectedShutdown: boolean;
  recordedAt: Timestamp | string;
}

export interface EmergencyAlert {
  alertId: string;
  userId: string;
  sessionId?: string | null;
  severity: EmergencySeverity;
  idempotencyKey: string;
  triggerType: 'manual_sos_button' | 'missed_checkin_timeout' | 'fall_detected' | 'voice_trigger';
  lastKnownLocation: GeoPoint;
  locationTimestamp: Timestamp | string;
  status: 'active' | 'acknowledged' | 'resolved' | 'cancelled_by_user';
  cancellationPinVerified?: boolean;
  cancellationReason?: string;
  notifiedContactsCount: number;
  acknowledgedContactIds: string[];
  policeNotified: boolean;
  officialReferenceNumber?: string | null;
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
  resolvedAt?: Timestamp | string | null;
}

export interface AlertDelivery {
  deliveryId: string;
  alertId: string;
  contactId: string;
  recipientPhoneNumber: string;
  channel: 'push_fcm' | 'sms' | 'voice_call';
  status: 'pending' | 'dispatched' | 'delivered' | 'failed';
  providerMessageId?: string;
  errorMessage?: string;
  dispatchedAt: Timestamp | string;
  deliveredAt?: Timestamp | string | null;
}

// ============================================================================
// MODULE F & G: MAPS, ASSISTANCE POINTS & HELPLINES
// ============================================================================

export type AssistancePointType =
  | 'police_station'
  | 'women_help_desk'
  | 'one_stop_centre'
  | 'hospital'
  | 'emergency_room'
  | 'verified_safe_business'
  | 'ngo_shelter'
  | 'legal_aid';

export interface AssistancePoint {
  pointId: string;
  name: string;
  type: AssistancePointType;
  address: string;
  location: {
    latitude: number;
    longitude: number;
  };
  phoneNumber: string;
  tollFreeNumber?: string;
  operatingHours: string; // e.g. "24/7" or "09:00 - 18:00"
  is24x7: boolean;
  isGovernmentVerified: boolean;
  verificationSource: string;
  lastVerifiedAt: Timestamp | string;
  supportedServices: string[];
}

// ============================================================================
// MODULE H & I: INCIDENT REPORTING & CIVIC CASES
// ============================================================================

export type InfrastructureIssueType =
  | 'broken_street_light'
  | 'dark_alley'
  | 'harassment_hotspot'
  | 'broken_footpath'
  | 'unsafe_public_transport_stop'
  | 'isolated_zone'
  | 'abandoned_building'
  | 'other';

export interface InfrastructureReport {
  reportId: string;
  reporterUserId: string; // Anonymous in public view
  isAnonymous: boolean;
  issueType: InfrastructureIssueType;
  title: string;
  description: string;
  location: {
    latitude: number;
    longitude: number;
    addressDescription?: string;
  };
  mediaUrls: string[];
  verificationCount: number; // Crowdsourced confirmation counter
  status: 'submitted' | 'under_review' | 'verified_by_community' | 'assigned_to_civic_body' | 'resolved' | 'expired';
  assignedOrganisationId?: string | null;
  assignedCaseId?: string | null;
  resolvedAt?: Timestamp | string | null;
  resolutionNotes?: string | null;
  expiresAt: Timestamp | string;
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
}

export interface CivicOrganisation {
  organisationId: string;
  name: string; // e.g. "Brihanmumbai Municipal Corporation (BMC)", "Pune Police"
  jurisdictionRegion: string;
  contactEmail: string;
  officialPhone: string;
  isActive: boolean;
  createdAt: Timestamp | string;
}

export interface CivicCase {
  caseId: string;
  organisationId: string;
  infrastructureReportIds: string[];
  issueType: InfrastructureIssueType;
  priority: 'low' | 'medium' | 'high' | 'critical';
  assignedOfficerName?: string;
  status: 'open' | 'in_progress' | 'rectified' | 'rejected';
  deadlineDate?: Timestamp | string;
  remedialEvidenceMediaUrls?: string[];
  notes?: string;
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
}

// ============================================================================
// COMMON API & HTTP INTERFACES
// ============================================================================

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    hasMore?: boolean;
    timestamp: string;
    correlationId?: string;
  };
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
    correlationId?: string;
    timestamp: string;
  };
}

export interface AuthenticatedUser {
  uid: string;
  email?: string;
  phoneNumber?: string;
  roles: UserRole[];
  accountStatus: AccountStatus;
  token?: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
  correlationId?: string;
}
