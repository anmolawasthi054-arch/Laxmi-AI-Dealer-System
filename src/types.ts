import { Timestamp } from 'firebase/firestore';

export type AgentRole =
  | 'ai_manager'
  | 'market_research'
  | 'lead_scoring'
  | 'marketing_content'
  | 'sales_assistant'
  | 'demo_onboarding'
  | 'trial_renewal'
  | 'customer_support';

export type ConsentStatus = 'unknown' | 'requested' | 'granted' | 'opted_out';
export type FollowUpStatus =
  | 'new'
  | 'qualified'
  | 'interested'
  | 'demo_sent'
  | 'trial_active'
  | 'converted'
  | 'lost'
  | 'do_not_contact';

export type LifecycleStatus = 'onboarding' | 'trial' | 'active_paid' | 'expired' | 'churned';

export type CampaignContentType =
  | 'instagram_reel'
  | 'facebook_post'
  | 'whatsapp_message'
  | 'demo_script'
  | 'headline'
  | 'problem_solution';

export type CampaignLanguage = 'english' | 'hindi' | 'hinglish';
export type ApprovalStatus = 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'archived';

export type TrialStatus = 'active' | 'expiring_soon' | 'expired' | 'converted';
export type OnboardingStatus = 'pending' | 'apk_installed' | 'guided_demo' | 'using_daily' | 'stalled';
export type ReminderStatus = 'none' | 'day_3_draft' | 'day_7_draft' | 'expiry_draft' | 'manual_sent';

export type RenewalStatus =
  | 'active'
  | 'renewal_pending'
  | 'expired'
  | 'cancelled'
  | 'awaiting_verification';

export type PaymentVerificationStatus = 'pending' | 'verified' | 'rejected' | 'refunded';

export type TicketCategory =
  | 'installation'
  | 'trial_access'
  | 'billing_upi'
  | 'subscription_activation'
  | 'app_usage'
  | 'bug_report'
  | 'other';

export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

export interface AdminRecord {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: 'super_admin' | 'admin' | 'reviewer';
  active: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface LeadRecord {
  id: string;
  shopName: string;
  ownerName: string;
  contactNumber: string;
  normalizedContact: string;
  city: string;
  area: string;
  shopCategory: string;
  repairingAvailable: boolean;
  mobileSellingAvailable: boolean;
  leadSource: string;
  publicInfoDate: string;
  consentStatus: ConsentStatus;
  leadScore: number;
  followUpStatus: FollowUpStatus;
  notes: string;
  nextFollowUpDate?: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ShopRecord {
  id: string;
  customerId: string;
  leadId?: string;
  shopName: string;
  ownerName: string;
  contactNumber: string;
  normalizedContact: string;
  city: string;
  area: string;
  repairingAvailable: boolean;
  mobileSellingAvailable: boolean;
  installedApkVersion?: string;
  lifecycleStatus: LifecycleStatus;
  notes: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CampaignRecord {
  id: string;
  title: string;
  contentType: CampaignContentType;
  language: CampaignLanguage;
  targetAudience: string;
  body: string;
  approvalStatus: ApprovalStatus;
  approvedBy?: string;
  approvedAt?: Timestamp | null;
  generatedByAgent: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DemoApkRecord {
  id: string;
  version: string;
  downloadUrl: string;
  releaseDate: string;
  installationGuide: string;
  demoInstructions: string;
  isActive: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ApkDistributionRecord {
  id: string;
  apkId: string;
  apkVersion: string;
  recipientType: 'lead' | 'shop';
  recipientId: string;
  recipientName: string;
  channel: 'whatsapp_manual' | 'email_manual' | 'sms_manual' | 'direct_link' | 'in_person';
  sharedAt: string;
  notes: string;
  createdBy: string;
  createdAt?: Timestamp | null;
}

export interface TrialRecord {
  id: string;
  customerId: string;
  shopName: string;
  shopId?: string;
  startDate: string;
  endDate: string;
  trialStatus: TrialStatus;
  onboardingStatus: OnboardingStatus;
  trialActivity: string;
  reminderStatus: ReminderStatus;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SubscriptionRecord {
  id: string;
  customerId: string;
  shopName: string;
  selectedPlan: string;
  planDurationDays: number;
  amount: number;
  subscriptionStart: string;
  subscriptionExpiry: string;
  renewalStatus: RenewalStatus;
  latestPaymentId?: string;
  notes?: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PaymentRecord {
  id: string;
  customerId: string;
  shopName: string;
  subscriptionId?: string;
  selectedPlan: string;
  planDurationDays: number;
  amount: number;
  upiReference: string;
  paymentDate: string;
  screenshotUrl?: string;
  verificationStatus: PaymentVerificationStatus;
  verificationNotes: string;
  verifiedBy?: string;
  verifiedAt?: Timestamp | null;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ConversationRecord {
  id: string;
  leadId?: string;
  shopName: string;
  channel: 'whatsapp' | 'phone_note' | 'in_person' | 'facebook' | 'instagram' | 'email';
  direction: 'inbound' | 'outbound_draft' | 'outbound_manual_sent';
  messageText: string;
  objectionTag?: string;
  approvalStatus: 'not_required' | 'pending_approval' | 'approved' | 'rejected';
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface TaskRecord {
  id: string;
  title: string;
  assignedAgent: string;
  relatedEntityType: 'lead' | 'shop' | 'trial' | 'subscription' | 'payment' | 'campaign' | 'ticket' | 'general';
  relatedEntityId?: string;
  dueDate: string;
  priority: Priority;
  status: 'pending' | 'awaiting_approval' | 'in_progress' | 'completed' | 'cancelled';
  notes: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SupportTicketRecord {
  id: string;
  customerId?: string;
  customerName: string;
  issueCategory: TicketCategory;
  description: string;
  priority: Priority;
  status: TicketStatus;
  resolutionNotes: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ActivityLogRecord {
  id: string;
  actorType: 'admin' | 'ai_manager' | 'specialist_agent';
  actorName: string;
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
  status: 'completed' | 'awaiting_approval' | 'failed' | 'info';
  createdBy: string;
  createdAt?: Timestamp | null;
}

export interface AgentRunRecord {
  id: string;
  agentRole: AgentRole;
  inputSummary: string;
  outputText: string;
  executionStatus: 'completed' | 'failed' | 'awaiting_approval';
  errorMessage?: string;
  humanApprovalRequired: boolean;
  approvalStatus: 'not_required' | 'pending' | 'approved' | 'rejected';
  relatedEntityId?: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ProductSettingsRecord {
  productName: string;
  platform: string;
  trialDurationDays: number;
  verifiedFeatures: string;
  verifiedPricing: string;
  supportContact: string;
  upiInstructions: string;
  boundariesNote: string;
  updatedBy?: string;
  updatedAt?: Timestamp | null;
}

export interface ManagerPlanStep {
  agentRole: Exclude<AgentRole, 'ai_manager'>;
  taskTitle: string;
  expectedInput: string;
  recommendedOutput: string;
  priority: Priority;
  requiresHumanApproval: boolean;
}

export interface ManagerPlanResponse {
  executiveSummary: string;
  riskAndComplianceCheck: string;
  plan: ManagerPlanStep[];
}

export interface AiUsageMetrics {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  estimatedCostInr: number;
  source: 'api' | 'estimated';
}

export interface AutopilotLeadAssessment {
  leadId: string;
  shopName: string;
  score: number;
  suggestedStatus: 'new' | 'qualified' | 'interested' | 'do_not_contact';
  reasoning: string;
  pitchDraft: string;
}

export interface AutopilotReelScript {
  title: string;
  hook: string;
  body: string;
  cta: string;
}

export interface AutopilotTrialReminder {
  trialId: string;
  shopName: string;
  messageDraft: string;
}

export interface AutopilotPipelineResponse {
  executiveSummary: string;
  leadAssessments: AutopilotLeadAssessment[];
  reelScript: AutopilotReelScript;
  reelStoryboards?: AutopilotReelScript[];
  trialReminders: AutopilotTrialReminder[];
}

export type NavSection =
  | 'dashboard'
  | 'ai_manager'
  | 'leads'
  | 'shops'
  | 'marketing'
  | 'sales'
  | 'demo_apk'
  | 'trials'
  | 'subscriptions'
  | 'support'
  | 'analytics'
  | 'logs'
  | 'team';

export type BookingRequestType = 'free_trial_demo' | 'buy_subscription' | 'callback';
export type BookingStatus = 'pending' | 'imported' | 'archived';

export interface PublicBookingRecord {
  id: string;
  shopName: string;
  ownerName: string;
  contactNumber: string;
  normalizedContact: string;
  city: string;
  area: string;
  shopCategory: string;
  repairingAvailable: boolean;
  mobileSellingAvailable: boolean;
  requestType: BookingRequestType;
  selectedPlanLabel: string;
  notes: string;
  status: BookingStatus;
  createdAt: string;
}

export interface PublicStoreConfig {
  bookingWhatsappNumber: string;
  heroVideoUrl: string;
  pricingDisplayNote: string;
  trialDays: number;
  supportNote: string;
}

export interface DealerDataset {
  leads: LeadRecord[];
  shops: ShopRecord[];
  campaigns: CampaignRecord[];
  demoApks: DemoApkRecord[];
  apkDistributions: ApkDistributionRecord[];
  trials: TrialRecord[];
  subscriptions: SubscriptionRecord[];
  payments: PaymentRecord[];
  conversations: ConversationRecord[];
  tasks: TaskRecord[];
  supportTickets: SupportTicketRecord[];
  activityLogs: ActivityLogRecord[];
  agentRuns: AgentRunRecord[];
  productSettings: ProductSettingsRecord;
}
