# NIRBHAYA — Cloud Firestore Database Architecture

This document defines the schema, data types, relationships, permissions, indexing, and retention rules for all Firestore collections in the NIRBHAYA backend.

---

## 1. High-Level Schema Architecture

```
/users/{userId}
/userSettings/{userId}
/trustedContacts/{contactId}
/trustedCircles/{circleId}
/communities/{communityId}
/communityMembers/{communityId_userId}
/posts/{postId}
/comments/{commentId}
/votes/{targetType_targetId_userId}
/conversations/{conversationId}
/messages/{messageId}
/events/{eventId}
/eventParticipants/{eventId_userId}
/safetySessions/{sessionId}
/locationUpdates/{updateId}
/safetyHeartbeats/{heartbeatId}
/emergencyAlerts/{alertId}
/alertDeliveries/{deliveryId}
/assistancePoints/{pointId}
/infrastructureReports/{reportId}
/reportVerifications/{reportId_userId}
/privateEvidence/{evidenceId}
/karmaTransactions/{transactionId}
/civicOrganisations/{organisationId}
/civicCases/{caseId}
/auditLogs/{logId}
/notifications/{notificationId}
```

---

## 2. Collections Specification

### 1. `users`
- **Document ID**: `userId` (matches Firebase Auth UID)
- **Key Fields**: `fullName` (string), `username` (string, unique), `email` (string), `phoneNumber` (string), `profileImage` (string), `preferredLanguage` ('en' | 'hi' | 'mr'), `accountStatus` ('active' | 'suspended' | 'deleted'), `verificationStatus` ('unverified' | 'verified'), `roles` (array), `karmaPoints` (number), `blockedUserIds` (array of UIDs), `privacySettings` (map), `notificationPreferences` (map), `createdAt` (Timestamp), `updatedAt` (Timestamp).
- **Security Rules**: Read by authenticated users; update by owner only (roles and karma balance can only be updated by server backend).

### 2. `trustedContacts`
- **Document ID**: `contactId` (UUID)
- **Key Fields**: `userId` (owner UID), `name` (string), `phoneNumber` (string), `relationship` ('family' | 'friend' | 'colleague' | 'partner' | 'other'), `isPrimaryEmergencyContact` (boolean), `canReceiveSOS` (boolean), `canViewLocationOnAmber` (boolean), `canViewLocationOnRed` (boolean), `circleIds` (array of strings), `verificationState` ('verified' | 'pending').
- **Security Rules**: Read/write only by owner (`request.auth.uid == resource.data.userId`).

### 3. `trustedCircles`
- **Document ID**: `circleId` (UUID)
- **Key Fields**: `userId` (owner UID), `name` (string), `memberContactIds` (array), `autoAlertOnAmber` (boolean), `autoAlertOnRed` (boolean).
- **Security Rules**: Read/write only by owner.

### 4. `safetySessions`
- **Document ID**: `sessionId` (UUID)
- **Key Fields**: `userId` (owner UID), `status` ('active' | 'completed' | 'cancelled' | 'escalated'), `destinationName` (string), `destinationCoordinates` (GeoPoint), `scheduledCheckinDeadline` (Timestamp), `lastHeartbeatAt` (Timestamp), `lastKnownLocation` (map with coordinates, accuracy, battery, connectivity), `severityLevel` ('green' | 'amber' | 'red'), `sharingToken` (UUID, set to 'REVOKED' when session concludes).
- **Security Rules**: Read by owner and authorized contacts; writes strictly mediated by Cloud Functions backend API.

### 5. `emergencyAlerts`
- **Document ID**: `alertId` (UUID)
- **Key Fields**: `userId` (owner UID), `severity` ('amber' | 'red'), `triggerSource` ('manual_button' | 'volume_key' | 'missed_checkin_timeout' | 'fall_detected'), `status` ('active' | 'acknowledged' | 'cancelled' | 'resolved'), `idempotencyKey` (string, unique per dispatch window), `lastKnownLocation` (map), `notifiedContacts` (array of recipient contact delivery entries), `officialEmergencyServicesPresented` (boolean, true for 112/181 presentation), `policeStationDispatched` (boolean, strictly false unless confirmed by live government integration).
- **Security Rules**: Direct client write disallowed; managed deterministically by backend SOS engine.

### 6. `assistancePoints`
- **Document ID**: `pointId`
- **Key Fields**: `name` (string), `category` ('police_station' | 'women_help_desk' | 'one_stop_centre' | 'hospital' | 'ngo' | 'legal_aid'), `coordinates` (GeoPoint), `address` (string), `city` (string), `emergencyHelpline` (string, e.g. 112, 181), `isVerified` (boolean), `lastVerifiedDate` (Timestamp).
- **Security Rules**: Public read for authenticated users; write restricted to civic agents and admins.

### 7. `infrastructureReports`
- **Document ID**: `reportId`
- **Key Fields**: `reporterUserId` (internal UID), `isAnonymous` (boolean), `issueType` ('broken_streetlight' | 'dark_stretch' | 'harassment_hotspot' | 'broken_footpath' | 'inaccessible_transit' | 'deserted_underpass' | 'other'), `title` (string), `description` (string), `locationName` (string), `coordinates` (GeoPoint), `verificationUpvotes` (number), `verificationDownvotes` (number), `civicStatus` ('submitted' | 'acknowledged' | 'in_progress' | 'resolved').
- **Security Rules**: Read by authenticated users; reporterUserId stripped on public queries when isAnonymous is true.

### 8. `privateEvidence`
- **Document ID**: `evidenceId`
- **Key Fields**: `userId` (owner UID), `title` (string), `incidentType` (string), `notesEncrypted` (encrypted string), `mediaFilePaths` (array of Storage paths), `incidentTimestamp` (Timestamp), `retentionDays` (number).
- **Security Rules**: Strictly owner-only read, write, delete (`resource.data.userId == request.auth.uid`). External or institutional access is prohibited.

### 9. `civicCases`
- **Document ID**: `caseId`
- **Key Fields**: `organisationId` (string), `reportId` (string), `caseNumber` (string), `issueType` (string), `assignedOfficerName` (string), `priority` ('low' | 'medium' | 'high' | 'urgent'), `status` ('assigned' | 'investigating' | 'action_taken' | 'closed'), `resolutionNotes` (string), `correctiveEvidenceUrls` (array of URLs).
- **Security Rules**: Read/write restricted to users with `civic_agent` or `admin` roles. Institutional isolation strictly enforced (no user journey access).
