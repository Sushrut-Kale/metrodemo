# NIRBHAYA — REST API Contract (v1)

Base URL:
- Local Development: `http://localhost:8080/api/v1`
- Cloud Functions Gen 2: `https://asia-south1-nirbhaya-safety-prod.cloudfunctions.net/api/api/v1`

---

## 1. Global Request & Response Specifications

### 1.1 Headers
| Header | Type | Required | Description |
|---|---|---|---|
| `Authorization` | `string` | Yes | `Bearer <Firebase_ID_Token>` |
| `Content-Type` | `string` | Yes | `application/json` |
| `X-Firebase-AppCheck` | `string` | Optional | Firebase App Check token (enforced in prod) |
| `X-Correlation-ID` | `string` | Optional | Client UUID for end-to-end request tracing |

### 1.2 Standard Success Response
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "hasMore": true,
    "timestamp": "2026-11-30T17:15:00.000Z"
  },
  "timestamp": "2026-11-30T17:15:00.000Z"
}
```

### 1.3 Standard Error Response
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      {
        "path": "username",
        "message": "Username can only contain alphanumeric characters and underscores"
      }
    ]
  },
  "timestamp": "2026-11-30T17:15:00.000Z"
}
```

### 1.4 Error Codes Matrix
| HTTP Status | Error Code | Description |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Schema validation failed (Zod) |
| `400` | `CANNOT_BLOCK_SELF` | Attempted to block self |
| `400` | `CANNOT_REPORT_SELF` | Attempted to report self |
| `401` | `UNAUTHORIZED` | Missing or invalid Bearer token |
| `401` | `TOKEN_EXPIRED` | Firebase ID token has expired; client must refresh |
| `403` | `ACCOUNT_SUSPENDED` | User account was suspended by moderation |
| `403` | `ACCOUNT_DELETED` | User account was deleted |
| `403` | `APP_CHECK_INVALID` | Invalid Firebase App Check token |
| `404` | `USER_NOT_FOUND` | Profile document does not exist |
| `404` | `ENDPOINT_NOT_FOUND`| Endpoint does not exist |
| `409` | `PROFILE_EXISTS` | User profile already initialized for this UID |
| `409` | `USERNAME_TAKEN` | Chosen username is already claimed |
| `429` | `RATE_LIMIT_EXCEEDED`| Exceeded API request allowance |
| `500` | `INTERNAL_SERVER_ERROR`| Unhandled server exception |

---

## 2. Endpoints: Authentication & User Management

### 2.1 `POST /users/profile`
Initialises a complete user profile in Firestore immediately after the client performs Firebase Auth signup (Google / Phone / Email).

**Request Body:**
```json
{
  "fullName": "Aarohi Deshmukh",
  "username": "aarohi_d",
  "phoneNumber": "+919876543210",
  "profileImage": "https://storage.googleapis.com/nirbhaya/profile/pic.jpg",
  "preferredLanguage": "hi",
  "privacyPreset": "friends_first"
}
```
*Note: `preferredLanguage` accepts `"en"`, `"hi"`, or `"mr"`. `privacyPreset` accepts `"friends_first"`, `"family_emergency_only"`, `"private_outing"`, `"party_mode"`, `"travel_mode"`, `"campus_mode"`, `"custom_mode"`.*

**Response (201 Created):**
```json
{
  "success": true,
  "message": "User profile created successfully",
  "data": {
    "userId": "firebase_auth_uid_here",
    "fullName": "Aarohi Deshmukh",
    "username": "aarohi_d",
    "email": "aarohi@example.com",
    "phoneNumber": "+919876543210",
    "profileImage": "https://storage.googleapis.com/nirbhaya/profile/pic.jpg",
    "preferredLanguage": "hi",
    "accountStatus": "active",
    "verificationStatus": "unverified",
    "roles": ["user"],
    "karmaPoints": 10,
    "blockedUserIds": [],
    "privacySettings": {
      "activePreset": "friends_first",
      "allowLocationSharingWithCircles": [],
      "allowActivityStatus": true,
      "allowPublicAnonymousPosts": true,
      "maskContactInfoInCommunity": true,
      "autoEscalationDelayMinutes": 5,
      "emergencySeverityThreshold": "medium",
      "requireExplicitConsentForTracking": true
    },
    "notificationPreferences": {
      "fcmTokens": [],
      "pushEnabled": true,
      "smsEnabled": true,
      "voiceEnabled": false,
      "channels": {
        "emergencyAlerts": true,
        "safetyCheckins": true,
        "directMessages": true,
        "communityActivity": true,
        "civicUpdates": true
      }
    },
    "createdAt": { "_seconds": 1700000000, "_nanoseconds": 0 },
    "updatedAt": { "_seconds": 1700000000, "_nanoseconds": 0 }
  },
  "timestamp": "2026-11-30T17:15:00.000Z"
}
```

### 2.2 `GET /users/me`
Retrieves the logged-in user's profile and privacy configuration.

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Profile retrieved successfully",
  "data": {
    "userId": "firebase_auth_uid_here",
    "fullName": "Aarohi Deshmukh",
    "username": "aarohi_d",
    "email": "aarohi@example.com",
    "phoneNumber": "+919876543210",
    "profileImage": "",
    "preferredLanguage": "hi",
    "accountStatus": "active",
    "verificationStatus": "unverified",
    "roles": ["user"],
    "karmaPoints": 10,
    "blockedUserIds": [],
    "privacySettings": { ... },
    "notificationPreferences": { ... },
    "createdAt": { ... },
    "updatedAt": { ... }
  },
  "timestamp": "2026-11-30T17:15:00.000Z"
}
```

### 2.3 `PATCH /users/me`
Updates user profile information, privacy presets, or notification preferences.

**Request Body (Partial):**
```json
{
  "fullName": "Aarohi D.",
  "preferredLanguage": "mr",
  "privacySettings": {
    "activePreset": "travel_mode",
    "autoEscalationDelayMinutes": 3
  },
  "notificationPreferences": {
    "channels": {
      "communityActivity": false
    }
  }
}
```

**Response (200 OK):**
Returns updated `UserProfile` payload.

### 2.4 `DELETE /users/me`
Soft-deletes the user's account, revokes all Firebase Auth refresh tokens, disables login, and records an immutable audit log entry.

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Account successfully deleted",
  "data": null,
  "timestamp": "2026-11-30T17:15:00.000Z"
}
```

### 2.5 `POST /users/block`
Blocks a target user ID. Blocked users cannot send direct messages or view location updates.

**Request Body:**
```json
{
  "targetUserId": "harassing_user_id_xyz"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "User successfully blocked",
  "data": null,
  "timestamp": "2026-11-30T17:15:00.000Z"
}
```

### 2.6 `POST /users/report`
Files a moderation report against a user.

**Request Body:**
```json
{
  "targetUserId": "abusive_user_id_xyz",
  "category": "harassment",
  "reason": "Repeated unsolicited private messages in community"
}
```
*Categories: `"harassment"`, `"hate_speech"`, `"spam"`, `"impersonation"`, `"inappropriate_content"`, `"other"`.*

**Response (201 Created):**
```json
{
  "success": true,
  "message": "User report submitted successfully",
  "data": {
    "reportId": "mock-report-id-123"
  },
  "timestamp": "2026-11-30T17:15:00.000Z"
}
```
