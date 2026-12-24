import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  serverTimestamp,
  type DocumentData,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType, BOOTSTRAPPED_ADMIN_EMAIL } from './firebase';
import { DEFAULT_PRODUCT_SETTINGS } from './agents';
import type {
  AdminRecord,
  DealerDataset,
  LeadRecord,
  ShopRecord,
  CampaignRecord,
  DemoApkRecord,
  ApkDistributionRecord,
  TrialRecord,
  SubscriptionRecord,
  PaymentRecord,
  ConversationRecord,
  TaskRecord,
  SupportTicketRecord,
  ActivityLogRecord,
  AgentRunRecord,
  ProductSettingsRecord,
} from '../types';

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Authentication required.');
  }
  return uid;
}

function mapDocs<T>(docs: Array<{ id: string; data: () => DocumentData }>): T[] {
  return docs.map((d) => ({ id: d.id, ...d.data() }) as T);
}

export async function verifyAndBootstrapAdmin(): Promise<AdminRecord | null> {
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) return null;

  const adminRef = doc(db, 'admins', user.uid);
  try {
    const snap = await getDoc(adminRef);
    if (snap.exists()) {
      const data = { id: snap.id, ...snap.data() } as AdminRecord;
      return data.active ? data : null;
    }

    // Bootstrap the designated initial admin on first verified login
    if (user.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
      const record = {
        uid: user.uid,
        email: user.email,
        displayName: (user.displayName || user.email.split('@')[0] || 'Admin').slice(0, 120),
        role: 'super_admin' as const,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(adminRef, record);
      try {
        await logActivity({
          actorType: 'admin',
          actorName: record.displayName,
          action: 'Admin initialized',
          entityType: 'admins',
          entityId: user.uid,
          summary: `Authorized administrator ${user.email} initialized dashboard access.`,
          status: 'info',
        });
      } catch (logErr) {
        console.warn('Non-fatal admin bootstrap log warning:', logErr);
      }
      return {
        id: user.uid,
        uid: record.uid,
        email: record.email,
        displayName: record.displayName,
        role: record.role,
        active: record.active,
      };
    }

    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `admins/${user.uid}`);
  }
}

export async function loadDealerDataset(): Promise<DealerDataset> {
  const uid = requireUid();
  try {
    const [
      leadsSnap,
      shopsSnap,
      campaignsSnap,
      apksSnap,
      distSnap,
      trialsSnap,
      subsSnap,
      paymentsSnap,
      convosSnap,
      tasksSnap,
      ticketsSnap,
      logsSnap,
      runsSnap,
      settingsSnap,
    ] = await Promise.all([
      getDocs(query(collection(db, 'leads'), orderBy('createdAt', 'desc'), limit(200))),
      getDocs(query(collection(db, 'shops'), orderBy('createdAt', 'desc'), limit(200))),
      getDocs(query(collection(db, 'campaigns'), orderBy('createdAt', 'desc'), limit(100))),
      getDocs(query(collection(db, 'demo_apks'), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(query(collection(db, 'apk_distributions'), orderBy('createdAt', 'desc'), limit(150))),
      getDocs(query(collection(db, 'trials'), orderBy('createdAt', 'desc'), limit(200))),
      getDocs(query(collection(db, 'subscriptions'), orderBy('createdAt', 'desc'), limit(200))),
      getDocs(query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(200))),
      getDocs(query(collection(db, 'conversations'), orderBy('createdAt', 'desc'), limit(200))),
      getDocs(query(collection(db, 'tasks'), orderBy('createdAt', 'desc'), limit(150))),
      getDocs(query(collection(db, 'support_tickets'), orderBy('createdAt', 'desc'), limit(150))),
      getDocs(query(collection(db, 'activity_logs'), orderBy('createdAt', 'desc'), limit(150))),
      getDocs(query(collection(db, 'agent_runs'), orderBy('createdAt', 'desc'), limit(100))),
      getDoc(doc(db, 'product_settings', 'laxmi_mobile_shop')),
    ]);

    const productSettings: ProductSettingsRecord = settingsSnap.exists()
      ? (settingsSnap.data() as ProductSettingsRecord)
      : { ...DEFAULT_PRODUCT_SETTINGS, updatedBy: uid };

    return {
      leads: mapDocs<LeadRecord>(leadsSnap.docs),
      shops: mapDocs<ShopRecord>(shopsSnap.docs),
      campaigns: mapDocs<CampaignRecord>(campaignsSnap.docs),
      demoApks: mapDocs<DemoApkRecord>(apksSnap.docs),
      apkDistributions: mapDocs<ApkDistributionRecord>(distSnap.docs),
      trials: mapDocs<TrialRecord>(trialsSnap.docs),
      subscriptions: mapDocs<SubscriptionRecord>(subsSnap.docs),
      payments: mapDocs<PaymentRecord>(paymentsSnap.docs),
      conversations: mapDocs<ConversationRecord>(convosSnap.docs),
      tasks: mapDocs<TaskRecord>(tasksSnap.docs),
      supportTickets: mapDocs<SupportTicketRecord>(ticketsSnap.docs),
      activityLogs: mapDocs<ActivityLogRecord>(logsSnap.docs),
      agentRuns: mapDocs<AgentRunRecord>(runsSnap.docs),
      productSettings,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'dealer_dataset');
  }
}

export async function logActivity(payload: {
  actorType: 'admin' | 'ai_manager' | 'specialist_agent';
  actorName: string;
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
  status: 'completed' | 'awaiting_approval' | 'failed' | 'info';
}): Promise<void> {
  const uid = requireUid();
  try {
    await addDoc(collection(db, 'activity_logs'), {
      actorType: payload.actorType,
      actorName: payload.actorName.slice(0, 120),
      action: payload.action.slice(0, 160),
      entityType: payload.entityType.slice(0, 64),
      ...(payload.entityId ? { entityId: payload.entityId.slice(0, 128) } : {}),
      summary: payload.summary.slice(0, 1000),
      status: payload.status,
      createdBy: uid,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'activity_logs');
  }
}

// Generic create/update/delete helpers with strict timestamp & ownership handling
export async function createRecord(colName: string, data: Record<string, unknown>): Promise<string> {
  const uid = requireUid();
  try {
    const clean: Record<string, unknown> = {
      ...data,
      createdBy: uid,
      createdAt: serverTimestamp(),
      ...(colName === 'apk_distributions' || colName === 'activity_logs'
        ? {}
        : { updatedAt: serverTimestamp() }),
    };
    const ref = await addDoc(collection(db, colName), clean);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, colName);
  }
}

export async function updateRecord(
  colName: string,
  id: string,
  data: Record<string, unknown>
): Promise<void> {
  requireUid();
  try {
    await updateDoc(doc(db, colName, id), {
      ...data,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${colName}/${id}`);
  }
}

export async function deleteRecord(colName: string, id: string): Promise<void> {
  requireUid();
  try {
    await deleteDoc(doc(db, colName, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${colName}/${id}`);
  }
}

export async function approveCampaign(id: string, status: 'approved' | 'rejected' | 'archived'): Promise<void> {
  const uid = requireUid();
  try {
    await updateDoc(doc(db, 'campaigns', id), {
      approvalStatus: status,
      approvedBy: uid,
      approvedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `campaigns/${id}`);
  }
}

export async function verifyPaymentStatus(
  id: string,
  status: 'verified' | 'rejected' | 'refunded',
  notes: string,
  subscriptionId?: string
): Promise<void> {
  const uid = requireUid();
  try {
    const payload: Record<string, unknown> = {
      verificationStatus: status,
      verificationNotes: notes.slice(0, 1000),
      verifiedBy: uid,
      verifiedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (subscriptionId) {
      payload.subscriptionId = subscriptionId.slice(0, 128);
    }
    await updateDoc(doc(db, 'payments', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `payments/${id}`);
  }
}

export async function saveProductSettings(settings: ProductSettingsRecord): Promise<void> {
  const uid = requireUid();
  try {
    await setDoc(doc(db, 'product_settings', 'laxmi_mobile_shop'), {
      productName: settings.productName.slice(0, 100) || 'Mobile Shop APK',
      platform: settings.platform.slice(0, 60) || 'Android APK',
      trialDurationDays: Math.max(1, Math.min(90, Math.round(settings.trialDurationDays || 10))),
      verifiedFeatures: settings.verifiedFeatures.slice(0, 4000),
      verifiedPricing: settings.verifiedPricing.slice(0, 2000),
      supportContact: settings.supportContact.slice(0, 200),
      upiInstructions: settings.upiInstructions.slice(0, 1000),
      boundariesNote: settings.boundariesNote.slice(0, 1000),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'product_settings/laxmi_mobile_shop');
  }
}

export async function listAdmins(): Promise<AdminRecord[]> {
  requireUid();
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
    return mapDocs<AdminRecord>(snap.docs);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admins');
  }
}

export async function addTeamAdmin(payload: {
  uid: string;
  email: string;
  displayName: string;
  role: 'super_admin' | 'admin' | 'reviewer';
  active: boolean;
}): Promise<void> {
  requireUid();
  const cleanUid = payload.uid.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      email: payload.email.trim().toLowerCase().slice(0, 200),
      displayName: payload.displayName.trim().slice(0, 120),
      role: payload.role,
      active: Boolean(payload.active),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `admins/${cleanUid}`);
  }
}

export async function updateTeamAdmin(
  adminId: string,
  payload: {
    displayName: string;
    role: 'super_admin' | 'admin' | 'reviewer';
    active: boolean;
  }
): Promise<void> {
  requireUid();
  try {
    await updateDoc(doc(db, 'admins', adminId), {
      displayName: payload.displayName.trim().slice(0, 120),
      role: payload.role,
      active: Boolean(payload.active),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `admins/${adminId}`);
  }
}

