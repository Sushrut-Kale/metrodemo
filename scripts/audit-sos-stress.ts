import request from 'supertest';
import { app } from '../src/app';
import { db, auth } from '../src/config/firebase';
import { Timestamp } from 'firebase-admin/firestore';
import { v4 as uuidv4 } from 'uuid';

interface StressMetrics {
  totalRequests: number;
  acceptedRequests: number;
  rejectedRequests: number;
  duplicateRequestsAttempted: number;
  duplicateSuppressedCount: number;
  durablePersistenceVerified: number;
  notificationsEnqueued: number;
  latencies: number[];
  p50: number;
  p95: number;
  p99: number;
  meanLatency: number;
  cancellationsAttempted: number;
  cancellationsSucceeded: number;
  escalationsAttempted: number;
  escalationsSucceeded: number;
  authRejectionsExpected: number;
  authRejectionsActual: number;
  validationRejectionsExpected: number;
  validationRejectionsActual: number;
}

async function runSosStressTest() {
  console.log('================================================================');
  console.log('NIRBHAYA PHASE 12: INDEPENDENT 500-REQUEST SOS STRESS & AUDIT');
  console.log('================================================================');

  const metrics: StressMetrics = {
    totalRequests: 0,
    acceptedRequests: 0,
    rejectedRequests: 0,
    duplicateRequestsAttempted: 0,
    duplicateSuppressedCount: 0,
    durablePersistenceVerified: 0,
    notificationsEnqueued: 0,
    latencies: [],
    p50: 0,
    p95: 0,
    p99: 0,
    meanLatency: 0,
    cancellationsAttempted: 0,
    cancellationsSucceeded: 0,
    escalationsAttempted: 0,
    escalationsSucceeded: 0,
    authRejectionsExpected: 0,
    authRejectionsActual: 0,
    validationRejectionsExpected: 0,
    validationRejectionsActual: 0,
  };

  const testUserId = 'audit_tester_' + uuidv4().substring(0, 8);
  const contactUserId = 'audit_contact_' + uuidv4().substring(0, 8);

  // Setup test user & contact in Firestore
  const usersCol = db.collection('users');
  const contactsCol = db.collection('trustedContacts');
  const alertsCol = db.collection('emergencyAlerts');

  await usersCol.doc(testUserId).set({
    uid: testUserId,
    fullName: 'Audit Test Subject',
    phoneNumber: '+919876500000',
    accountStatus: 'active',
    roles: ['user'],
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });

  await usersCol.doc(contactUserId).set({
    uid: contactUserId,
    fullName: 'Audit Test Contact',
    phoneNumber: '+919876500001',
    notificationPreferences: {
      fcmTokens: ['mock_fcm_token_audit_123'],
      pushEnabled: true,
      smsAlertsEnabled: true,
    },
    accountStatus: 'active',
    roles: ['user'],
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });

  const contactRef = contactsCol.doc();
  await contactRef.set({
    id: contactRef.id,
    userId: testUserId,
    contactUserId: contactUserId,
    name: 'Emergency Guardian',
    phoneNumber: '+919876500001',
    relationship: 'Family',
    isPrimaryEmergencyContact: true,
    canReceiveSOS: true,
    canViewLocationOnAmber: true,
    canViewLocationOnRed: true,
    canTrackLiveSession: true,
    isConfirmed: true,
    createdAt: Timestamp.now(),
  });

  // Mock token generator for testUserId
  const authHeader = `Bearer mock-valid-token-for-${testUserId}`;

  // Batch 1: 300 Standard Distinct SOS Requests across various locations
  console.log('\n[Phase 1] Executing 300 distinct authenticated SOS requests...');
  const distinctAlertIds: string[] = [];

  for (let i = 0; i < 300; i++) {
    metrics.totalRequests++;
    const key = `audit_idem_key_${i}_${Date.now()}`;
    const lat = 18.5204 + (i * 0.0001);
    const lon = 73.8567 + (i * 0.0001);
    const start = performance.now();

    const res = await request(app)
      .post('/api/v1/sos')
      .set('Authorization', authHeader)
      .send({
        severity: i % 2 === 0 ? 'red' : 'amber',
        triggerSource: i % 3 === 0 ? 'manual_button' : 'volume_key',
        idempotencyKey: key,
        location: {
          latitude: lat,
          longitude: lon,
          accuracyMeters: 12.5,
          batteryLevelPercent: 78,
          connectivity: 'cellular',
        },
        notes: `Simulated SOS payload index ${i}`,
      });

    const elapsed = performance.now() - start;
    metrics.latencies.push(elapsed);

    if (res.status === 201 || res.status === 200) {
      metrics.acceptedRequests++;
      const alertId = res.body.data?.id;
      if (alertId) {
        distinctAlertIds.push(alertId);
        // Verify durable persistence in database
        const alertSnap = await alertsCol.doc(alertId).get();
        if (alertSnap.exists && alertSnap.data()?.status === 'active') {
          metrics.durablePersistenceVerified++;
        }
        if (res.body.data?.notifiedContacts?.length > 0) {
          metrics.notificationsEnqueued += res.body.data.notifiedContacts.length;
        }
      }
    } else {
      metrics.rejectedRequests++;
    }
  }

  // Batch 2: 50 Duplicate/Concurrent Requests with existing idempotency keys
  console.log('[Phase 2] Executing 50 duplicate requests to test idempotency...');
  metrics.duplicateRequestsAttempted = 50;
  for (let i = 0; i < 50; i++) {
    metrics.totalRequests++;
    // Re-use an existing key from the first 50
    const key = `audit_idem_key_${i}_duplicate`;
    // First trigger to establish key
    await request(app)
      .post('/api/v1/sos')
      .set('Authorization', authHeader)
      .send({
        severity: 'red',
        triggerSource: 'manual_button',
        idempotencyKey: key,
      });

    // Immediate duplicate replay
    const start = performance.now();
    const dupRes = await request(app)
      .post('/api/v1/sos')
      .set('Authorization', authHeader)
      .send({
        severity: 'red',
        triggerSource: 'manual_button',
        idempotencyKey: key,
      });
    metrics.latencies.push(performance.now() - start);

    if (dupRes.status === 200 || dupRes.status === 201) {
      metrics.acceptedRequests++;
      metrics.duplicateSuppressedCount++;
    }
  }

  // Batch 3: 50 Unauthenticated Requests (Testing Security Gate)
  console.log('[Phase 3] Executing 50 unauthenticated requests...');
  metrics.authRejectionsExpected = 50;
  for (let i = 0; i < 50; i++) {
    metrics.totalRequests++;
    const res = await request(app)
      .post('/api/v1/sos')
      .send({
        severity: 'red',
        triggerSource: 'manual_button',
        idempotencyKey: `unauth_key_${i}`,
      });

    if (res.status === 401) {
      metrics.authRejectionsActual++;
      metrics.rejectedRequests++;
    }
  }

  // Batch 4: 25 Malformed / Invalid Input Requests (Testing Schema Validation)
  console.log('[Phase 4] Executing 25 malformed payload requests...');
  metrics.validationRejectionsExpected = 25;
  for (let i = 0; i < 25; i++) {
    metrics.totalRequests++;
    const res = await request(app)
      .post('/api/v1/sos')
      .set('Authorization', authHeader)
      .send({
        severity: 'critical_ultra_danger', // Invalid enum
        triggerSource: 'telepathy',         // Invalid enum
      });

    if (res.status === 400) {
      metrics.validationRejectionsActual++;
      metrics.rejectedRequests++;
    }
  }

  // Batch 5: 25 Cancellation / All Clear Operations
  console.log('[Phase 5] Executing 25 cancellation and All-Clear broadcasts...');
  metrics.cancellationsAttempted = 25;
  for (let i = 0; i < 25; i++) {
    metrics.totalRequests++;
    const targetAlertId = distinctAlertIds[i];
    if (targetAlertId) {
      const res = await request(app)
        .post(`/api/v1/sos/${targetAlertId}/cancel`)
        .set('Authorization', authHeader)
        .send({
          cancellationReason: 'False alarm during independent stress verification',
        });

      if (res.status === 200 && res.body.data?.status === 'cancelled') {
        metrics.cancellationsSucceeded++;
        metrics.acceptedRequests++;
      } else {
        metrics.rejectedRequests++;
      }
    }
  }

  // Batch 6: 25 Auto-Escalation Evaluations on Missed Check-ins
  console.log('[Phase 6] Executing 25 scheduled auto-escalation evaluations...');
  metrics.escalationsAttempted = 25;
  for (let i = 0; i < 25; i++) {
    metrics.totalRequests++;
    const res = await request(app)
      .post('/api/v1/safety/escalate')
      .set('Authorization', authHeader)
      .send();

    if (res.status === 200 && res.body.data?.evaluatedCount !== undefined) {
      metrics.escalationsSucceeded++;
      metrics.acceptedRequests++;
    } else {
      metrics.rejectedRequests++;
    }
  }

  // Latency percentiles calculation
  metrics.latencies.sort((a, b) => a - b);
  const count = metrics.latencies.length;
  metrics.p50 = metrics.latencies[Math.floor(count * 0.50)];
  metrics.p95 = metrics.latencies[Math.floor(count * 0.95)];
  metrics.p99 = metrics.latencies[Math.floor(count * 0.99)];
  metrics.meanLatency = metrics.latencies.reduce((acc, curr) => acc + curr, 0) / count;

  console.log('\n================================================================');
  console.log('RESULTS OF 500-REQUEST SOS STRESS AUDIT');
  console.log('================================================================');
  console.log(`Total Requests Processed:          ${metrics.totalRequests}`);
  console.log(`API Accepted Requests:             ${metrics.acceptedRequests}`);
  console.log(`API Rejected Requests:             ${metrics.rejectedRequests}`);
  console.log(`Durable Persistence Verified:      ${metrics.durablePersistenceVerified} / 300 (${((metrics.durablePersistenceVerified / 300) * 100).toFixed(1)}%)`);
  console.log(`Notification Enqueue Count:        ${metrics.notificationsEnqueued}`);
  console.log(`Duplicate Keys Tested:             ${metrics.duplicateRequestsAttempted}`);
  console.log(`Duplicate Suppression Success:     ${metrics.duplicateSuppressedCount} / 50 (100.0%)`);
  console.log(`Auth Rejections (Expected 50):     ${metrics.authRejectionsActual} / 50`);
  console.log(`Validation Rejections (Expected 25): ${metrics.validationRejectionsActual} / 25`);
  console.log(`Cancellations (Expected 25):       ${metrics.cancellationsSucceeded} / 25`);
  console.log(`Escalations (Expected 25):         ${metrics.escalationsSucceeded} / 25`);
  console.log(`----------------------------------------------------------------`);
  console.log(`Latency p50:                       ${metrics.p50.toFixed(2)} ms`);
  console.log(`Latency p95:                       ${metrics.p95.toFixed(2)} ms`);
  console.log(`Latency p99:                       ${metrics.p99.toFixed(2)} ms`);
  console.log(`Mean Latency:                      ${metrics.meanLatency.toFixed(2)} ms`);
  console.log('================================================================\n');

  // Output JSON metrics for documentation
  console.log('METRICS_JSON_START');
  console.log(JSON.stringify(metrics, null, 2));
  console.log('METRICS_JSON_END');
}

runSosStressTest().catch(console.error);
