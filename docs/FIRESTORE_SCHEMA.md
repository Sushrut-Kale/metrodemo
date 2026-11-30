# NIRBHAYA — Cloud Firestore Database Architecture

This document defines the schema, data types, relationships, permissions, indexing, and retention rules for all Firestore collections in the NIRBHAYA backend.

---

## 1. High-Level Schema Architecture

```
/users/{userId}
  ├── /userSettings/default
  ├── /trustedContacts/{contactId}
  ├── /trustedCircles/{circleId}
  ├── /consentRecords/{consentId}
  └── /privateEvidence/{evidenceId}

/communities/{communityId}
  ├── /members/{userId}
  ├── /posts/{postId}
  │     └── /comments/{commentId}

/conversations/{conversationId}
  └── /messages/{messageId}

/safetySessions/{sessionId}
  ├── /locationUpdates/{updateId}
  └── /safetyHeartbeats/{heartbeatId}

/emergencyAlerts/{alertId}
  └── /alertDeliveries/{deliveryId}

/assistancePoints/{pointId}
/infrastructureReports/{reportId}
  └── /reportVerifications/{verificationId}

/civicOrganisations/{organisationId}
  └── /civicCases/{caseId}

/auditLogs/{logId}
/notifications/{notificationId}
```

---

## 2. Detailed Collection Specifications

### 2.1 `users`
- **Document ID**: `{userId}` (matches Firebase Auth UID)
- **Required Fields**:
  - `userId` (string)
  - `fullName` (string)
  - `username` (string, unique)
  - `email` (string | null)
  - `phoneNumber` (string | null)
  - `profileImage` (string | null)
  - `preferredLanguage` (string: `'en' | 'hi' | 'mr'`)
  - `accountStatus` (string: `'active' | 'suspended' | 'deactivated' | 'pending_deletion'`)
  - `verificationStatus` (string: `'unverified' | 'pending' | 'verified_individual' | 'verified_institution' | 'rejected'`)
  - `roles` (array of strings: `['user', 'moderator', etc.]`)
  - `blockedUserIds` (array of strings)
  - `createdAt` (timestamp)
  - `updatedAt` (timestamp)
- **Optional Fields**:
  - `lastLoginAt` (timestamp | null)
  - `bio` (string)
- **Relationships**:
  - 1:1 with Firebase Auth user.
  - 1:N with `trustedContacts`, `safetySessions`, `emergencyAlerts`, `posts`.
- **Read Permission**: Self (full), other authenticated users (public profile projection only, excluding phone, blocked list, and settings).
- **Write Permission**: Self can update bio, name, image; roles, accountStatus and verificationStatus strictly restricted to backend Admin/Cloud Functions.
- **Retention**: Preserved until account deletion request (soft-deleted with 30-day grace period, then hard-deleted per DPDP Act standards).
- **Indexes**: `username ASC` (unique lookup).

### 2.2 `users/{userId}/userSettings/default`
- **Document ID**: `default`
- **Required Fields**:
  - `preset` (string: `'friends_first' | 'family_emergency_only' | 'private_outing' | 'party_mode' | 'travel_mode' | 'campus_mode' | 'custom'`)
  - `allowLocationSharingDuringActiveSOS` (boolean)
  - `allowLocationSharingDuringAmberAlert` (boolean)
  - `allowAnonymousPosting` (boolean)
  - `profileVisibility` (string: `'public' | 'contacts_only' | 'private'`)
  - `showLastActiveStatus` (boolean)
  - `autoEscalationDelayMinutes` (number)
  - `requireExplicitConfirmationForCheckins` (boolean)
  - `notificationPreferences` (map: pushEnabled, smsEmergencyFallback, etc.)
  - `updatedAt` (timestamp)
- **Read/Write Permission**: Strictly owner only (`request.auth.uid == userId`).

### 2.3 `users/{userId}/trustedContacts/{contactId}`
- **Document ID**: `{contactId}` (UUID v4)
- **Required Fields**:
  - `contactId` (string)
  - `userId` (string)
  - `contactName` (string)
  - `phoneNumber` (string, E.164 format)
  - `relationship` (string: `'family' | 'friend' | 'colleague' | 'neighbour' | 'guardian' | 'other'`)
  - `isEmergencyContact` (boolean)
  - `isPrimary` (boolean)
  - `circleIds` (array of strings)
  - `receiveSmsAlerts` (boolean)
  - `receiveVoiceCalls` (boolean)
  - `canViewLiveLocationOnSOS` (boolean)
  - `canViewLiveLocationOnAmber` (boolean)
  - `isOwnershipVerified` (boolean)
  - `createdAt` (timestamp)
  - `updatedAt` (timestamp)
- **Read/Write Permission**: Strictly owner only (`request.auth.uid == userId`).

### 2.4 `users/{userId}/trustedCircles/{circleId}`
- **Document ID**: `{circleId}` (UUID v4 or slug)
- **Required Fields**:
  - `circleId` (string)
  - `userId` (string)
  - `name` (string)
  - `contactIds` (array of strings)
  - `colorTag` (string)
  - `createdAt` (timestamp)
- **Read/Write Permission**: Strictly owner only.

### 2.5 `safetySessions/{sessionId}`
- **Document ID**: `{sessionId}` (UUID v4)
- **Required Fields**:
  - `sessionId` (string)
  - `userId` (string)
  - `status` (string: `'active' | 'completed' | 'missed_checkin' | 'escalated_to_sos' | 'aborted'`)
  - `startLocation` (map: lat, lng, accuracyMeters)
  - `currentLocation` (map: lat, lng, accuracyMeters)
  - `lastHeartbeatAt` (timestamp)
  - `nextCheckinDeadline` (timestamp)
  - `checkinIntervalMinutes` (number)
  - `deviceConnectivityStatus` (string: `'online' | 'weak' | 'offline'`)
  - `expectedShutdownReported` (boolean)
  - `startedAt` (timestamp)
- **Subcollections**:
  - `locationUpdates/{updateId}`: High-frequency breadcrumbs.
  - `safetyHeartbeats/{heartbeatId}`: Heartbeat check records.
- **Read Permission**: Session owner. Authorised trusted contacts during active emergency only.
- **Write Permission**: Managed via backend Cloud Functions / Server APIs.
- **Retention**: 90 days after session completion, unless flagged for investigation or evidentiary retention.

### 2.6 `emergencyAlerts/{alertId}`
- **Document ID**: `{alertId}` (UUID v4)
- **Required Fields**:
  - `alertId` (string)
  - `userId` (string)
  - `severity` (string: `'GREEN' | 'AMBER' | 'RED'`)
  - `idempotencyKey` (string, unique prevention)
  - `triggerType` (string: `'manual_sos_button' | 'missed_checkin_timeout' | 'fall_detected' | 'voice_trigger'`)
  - `lastKnownLocation` (map: lat, lng, accuracyMeters)
  - `locationTimestamp` (timestamp)
  - `status` (string: `'active' | 'acknowledged' | 'resolved' | 'cancelled_by_user'`)
  - `notifiedContactsCount` (number)
  - `acknowledgedContactIds` (array of strings)
  - `policeNotified` (boolean)
  - `createdAt` (timestamp)
  - `updatedAt` (timestamp)
- **Read Permission**: Owner and authorised emergency contacts.
- **Write Permission**: Server-side only via Cloud Functions with deterministic escalation engine.
- **Retention**: Permanent audit record (immutable security requirement).

### 2.7 `assistancePoints/{pointId}`
- **Document ID**: `{pointId}` (e.g. `ps_mumbai_bandra_01`, `hosp_pune_kem_01`)
- **Required Fields**:
  - `pointId` (string)
  - `name` (string)
  - `type` (string: `'police_station' | 'women_help_desk' | 'one_stop_centre' | 'hospital' | 'emergency_room' | 'verified_safe_business' | 'ngo_shelter' | 'legal_aid'`)
  - `address` (string)
  - `location` (geopoint: lat, lng)
  - `phoneNumber` (string)
  - `operatingHours` (string)
  - `is24x7` (boolean)
  - `isGovernmentVerified` (boolean)
  - `verificationSource` (string)
  - `lastVerifiedAt` (timestamp)
- **Read Permission**: Public read (all authenticated and unauthenticated users for safety).
- **Write Permission**: Admin only.

### 2.8 `infrastructureReports/{reportId}`
- **Document ID**: `{reportId}` (UUID v4)
- **Required Fields**:
  - `reportId` (string)
  - `reporterUserId` (string, hidden in public read if `isAnonymous == true`)
  - `isAnonymous` (boolean)
  - `issueType` (string: `'broken_street_light' | 'dark_alley' | 'harassment_hotspot' | 'broken_footpath' | etc.`)
  - `title` (string)
  - `description` (string)
  - `location` (geopoint: lat, lng)
  - `mediaUrls` (array of strings)
  - `verificationCount` (number)
  - `status` (string: `'submitted' | 'under_review' | 'verified_by_community' | 'assigned_to_civic_body' | 'resolved' | 'expired'`)
  - `createdAt` (timestamp)
  - `updatedAt` (timestamp)
- **Read Permission**: Public read for community members (excluding private reporter identity when anonymous).
- **Write Permission**: Authenticated users can create. Status transitions restricted to moderators and civic admins.
- **Retention**: Active reports kept until 180 days after resolution.

### 2.9 `civicCases/{caseId}`
- **Document ID**: `{caseId}` (UUID v4)
- **Required Fields**:
  - `caseId` (string)
  - `organisationId` (string)
  - `infrastructureReportIds` (array of strings)
  - `issueType` (string)
  - `priority` (string: `'low' | 'medium' | 'high' | 'critical'`)
  - `status` (string: `'open' | 'in_progress' | 'rectified' | 'rejected'`)
  - `createdAt` (timestamp)
  - `updatedAt` (timestamp)
- **Read/Write Permission**: Civic Admin of that organisation or System Admin.
