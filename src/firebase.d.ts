import type { Auth, GoogleAuthProvider, User, UserCredential } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import type {
  CommitmentRecord,
  DiscoveryFilters,
  Gender,
  MemberProfile,
  PlatformStats,
  ProfileIntention,
  ProposalRecord,
  ReportReason,
  SponsoredAd,
  UserPrivateAccount,
  VideoType,
} from './types';

export const auth: Auth;
export const db: Firestore;
export const googleProvider: GoogleAuthProvider;

export const OperationType: {
  readonly CREATE: 'create';
  readonly UPDATE: 'update';
  readonly DELETE: 'delete';
  readonly LIST: 'list';
  readonly GET: 'get';
  readonly WRITE: 'write';
};

export function handleFirestoreError(error: unknown, operationType: string, path: string | null): never;
export function sanitizeHttpUrl(rawUrl: string | null | undefined): string;
export function clampString(val: string, maxLen: number): string;
export function sha256Hex(value: string): Promise<string>;
export function makeId(prefix?: string): string;
export function makePairKey(uidA: string, uidB: string): string;
export function timestampToMs(ts: any): number;

export function subscribeAuth(callback: (user: User | null) => void): () => void;
export function signInWithGoogle(): Promise<UserCredential>;
export function signInWithEmail(email: string, password: string): Promise<UserCredential>;
export function signOutAccount(): Promise<void>;
export function checkEmailBlocked(email: string): Promise<boolean>;

export function getPlatformStats(): Promise<PlatformStats>;
export function subscribePlatformStats(onData: (stats: PlatformStats) => void): () => void;

export function getMyProfile(uid: string): Promise<MemberProfile | null>;
export function getMyPrivateAccount(uid: string): Promise<UserPrivateAccount | null>;
export function getProfileContact(uid: string): Promise<string>;

export interface RegisterAccountPayload {
  Gender: Gender;
  Profile_Intention: ProfileIntention;
  Full_Name: string;
  Age: number;
  Nationality: string;
  Belief: string;
  Country: string;
  City: string;
  Registered_Email: string;
  Password?: string;
  Security_Question: string;
  Security_Answer: string;
  Contact_Info: string;
  Contact_Process: string;
  Who_They_Are: string;
  Past_Life: string;
  Looking_For: string;
  Marriage_Condition: string;
  Picture_Link: string;
  Video_Link: string;
  Video_Type: VideoType;
}

export function registerAccountAndProfile(
  payload: RegisterAccountPayload,
  useCurrentAuthUser?: boolean
): Promise<MemberProfile>;

export function updateProfileDetails(
  uid: string,
  updates: Partial<RegisterAccountPayload>
): Promise<void>;

export function getRecoveryQuestionByEmail(email: string): Promise<string>;
export function verifySecurityAnswerAndSendReset(email: string, answer: string): Promise<boolean>;
export function changeSignedInPassword(newPassword: string): Promise<void>;
export function updateSecurityQuestionAndAnswer(
  uid: string,
  registeredEmail: string,
  question: string,
  answer: string
): Promise<void>;

export interface PaginatedResult<T> {
  items: T[];
  rawCount?: number;
  nextCursor: any;
  hasMore: boolean;
}

export function fetchDiscoveryProfiles(params?: {
  filters?: Partial<DiscoveryFilters>;
  pageSize?: number;
  cursor?: any;
}): Promise<PaginatedResult<MemberProfile>>;

export function sendProposal(params: {
  senderUid: string;
  receiverUid: string;
  intention: ProfileIntention;
  message: string;
}): Promise<string>;

export function respondToProposal(
  proposalId: string,
  action: 'Accepted' | 'Rejected' | 'Cancelled'
): Promise<void>;

export function endCommitment(commitmentId: string): Promise<void>;

export function fetchMyProposals(
  uid: string,
  pageSize?: number,
  cursor?: any
): Promise<PaginatedResult<ProposalRecord>>;

export function fetchMyCommitments(
  uid: string,
  pageSize?: number,
  cursor?: any
): Promise<PaginatedResult<CommitmentRecord>>;

export function fetchActiveAdvertisements(
  pageSize?: number,
  cursor?: any
): Promise<PaginatedResult<SponsoredAd>>;

export function fetchMyAdvertisements(uid: string): Promise<SponsoredAd[]>;

export function publishAdvertisement(params: {
  ownerProfile: MemberProfile;
  targetProfileUid: string;
  title: string;
  note: string;
  mediaType: 'auto' | 'youtube' | 'youtube_short' | 'video' | 'image';
  mediaUrl: string;
  paypalTransactionRef?: string;
  amountUsd?: number;
}): Promise<string>;

export function expireAdvertisement(adId: string): Promise<void>;
export function reportAdvertisement(adId: string, reason: ReportReason, details?: string): Promise<void>;
export function deleteUserAccount(uid: string): Promise<void>;

export const firebaseInitError: string;
export const PRIMARY_ADMIN_EMAIL: string;
export const DEFAULT_PAYPAL_CONFIG: import('./types').PayPalConfig;

export function checkIsAdmin(): Promise<boolean>;
export function fetchAdminList(): Promise<import('./types').AdminEntry[]>;
export function addAdminByEmail(email: string): Promise<void>;
export function removeAdminByEmail(email: string): Promise<void>;
export function getPayPalConfig(): Promise<import('./types').PayPalConfig>;
export function subscribePayPalConfig(
  onData: (config: import('./types').PayPalConfig) => void
): () => void;
export function savePayPalConfig(config: import('./types').PayPalConfig): Promise<void>;
export function fetchAdminReports(): Promise<import('./types').ReportRecord[]>;
export function fetchAdminAllAds(): Promise<SponsoredAd[]>;
export function adminUpdateAdStatus(
  adId: string,
  nextStatus: 'Active' | 'Expired' | 'Reported_Removed'
): Promise<void>;
export function adminDeleteAdPermanently(adId: string): Promise<void>;
export function fetchAdminUsers(): Promise<MemberProfile[]>;
export function adminModerateUser(
  uid: string,
  action: 'suspend' | 'hide' | 'restore'
): Promise<void>;

