export type ThemeMode = 'light' | 'dark';
export type Language = 'en' | 'ar';
export type Gender = 'Male' | 'Female';
export type ProfileIntention = 'Seeking Marriage' | 'Seeking Right Owned to be Married';
export type VideoType = '' | 'auto' | 'youtube' | 'youtube_short' | 'video';
export type ProposalStatus = 'Pending' | 'Accepted' | 'Rejected' | 'Cancelled';
export type CommitmentStatus = 'Active' | 'Not Committed Anymore';
export type AdStatus = 'Active' | 'Expired' | 'Reported_Removed';
export type ReportReason = 'Nudity' | 'Sexual Content' | 'Profanity / Bad Language';

export interface MemberProfile {
  uid: string;
  Marital_Status_ID: string;
  Full_Name: string;
  Gender: Gender;
  Profile_Intention: ProfileIntention;
  Age: number;
  Nationality: string;
  Belief: string;
  Country: string;
  City: string;
  Contact_Process: string;
  Who_They_Are: string;
  Past_Life: string;
  Looking_For: string;
  Marriage_Condition: string;
  Picture_Link: string;
  Video_Link: string;
  Video_Type: VideoType;
  Account_Status: 'Active' | 'Deleted';
  Search_Visible: boolean;
  Max_Commitments: number;
  Active_Commitments: number;
  Ended_Commitments: number;
  lastCommitmentId: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface UserPrivateAccount {
  uid: string;
  Registered_Email: string;
  emailHash: string;
  Security_Question: string;
  Security_Answer_Hash: string;
  Account_Status: 'Active' | 'Deleted';
}

export interface PlatformStats {
  nextMaritalSeq: number;
  Total_Users: number;
  Active_Users: number;
  Total_Advertisements: number;
  Active_Advertisements: number;
  Total_Proposals: number;
  Active_Commitments: number;
  updatedAt?: any;
}

export interface ProposalRecord {
  proposalId: string;
  senderUid: string;
  senderName: string;
  senderMaritalId: string;
  receiverUid: string;
  receiverName: string;
  receiverMaritalId: string;
  participants: string[];
  intention: ProfileIntention;
  message: string;
  status: ProposalStatus;
  createdAt?: any;
  updatedAt?: any;
}

export interface CommitmentRecord {
  commitmentId: string;
  proposalId: string;
  partnerAUid: string;
  partnerAName: string;
  partnerAMaritalId: string;
  partnerBUid: string;
  partnerBName: string;
  partnerBMaritalId: string;
  participants: string[];
  intention: ProfileIntention;
  status: CommitmentStatus;
  startedAt?: any;
  endedAt?: any;
  endedBy?: string | null;
  updatedAt?: any;
}

export interface SponsoredAd {
  adId: string;
  ownerUid: string;
  targetProfileUid: string;
  advertiserName: string;
  advertiserMaritalId: string;
  title: string;
  note: string;
  mediaType: 'auto' | 'youtube' | 'youtube_short' | 'video' | 'image';
  mediaUrl: string;
  paypalTransactionRef: string;
  amountUsd: number;
  Start_Date: any;
  End_Date: any;
  Ad_Status: AdStatus;
  reportedBy?: string | null;
  reportReason?: string | null;
  createdAt?: any;
  updatedAt?: any;
}

export interface DiscoveryFilters {
  searchName: string;
  intention: '' | ProfileIntention;
  gender: '' | Gender;
  minAge: string;
  maxAge: string;
  nationality: string;
  belief: string;
  country: string;
  city: string;
}

export interface AdminEntry {
  email: string;
  addedBy: string;
  createdAt?: any;
  isPrimary?: boolean;
}

export interface PayPalConfig {
  hostedButtonId: string;
  sdkClientId: string;
  currency: string;
  amountUsd: number;
  fallbackCheckoutUrl: string;
  updatedBy?: string;
  updatedAt?: any;
}

export interface ReportRecord {
  reportId: string;
  adId: string;
  reporterUid: string;
  reason: ReportReason;
  details: string;
  createdAt?: any;
}

