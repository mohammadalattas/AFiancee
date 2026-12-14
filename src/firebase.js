import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updatePassword,
  sendPasswordResetEmail,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  deleteDoc,
  collection,
  query,
  where,
  limit,
  startAfter,
  runTransaction,
  serverTimestamp,
  Timestamp,
  onSnapshot,
} from 'firebase/firestore';
const cleanEnv = (v) =>
  String(v || '')
    .trim()
    .replace(/^(['"])(.*)\1$/, '$2')
    .trim();

const firebaseConfig = {
  apiKey: cleanEnv(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: cleanEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: cleanEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: cleanEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: cleanEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: cleanEnv(import.meta.env.VITE_FIREBASE_APP_ID),
  firestoreDatabaseId: cleanEnv(import.meta.env.VITE_FIREBASE_DATABASE_ID) || '(default)',
};

export let firebaseInitError = '';
let app = null;
export let auth = null;
export let db = null;
export const googleProvider = new GoogleAuthProvider();

try {
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    firebaseInitError =
      'Firebase configuration secrets (VITE_FIREBASE_API_KEY, VITE_FIREBASE_PROJECT_ID) are missing or empty.';
  } else {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
} catch (error) {
  firebaseInitError =
    error instanceof Error ? error.message : 'Unable to initialize Firebase configuration.';
}

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

export function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid ?? null,
      email: auth?.currentUser?.email ?? null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId ?? null,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export function sanitizeHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    if (!/\s/.test(trimmed) && /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}([/?#].*)?$/.test(trimmed)) {
      trimmed = `https://${trimmed}`;
    } else {
      return '';
    }
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().slice(0, 1000);
    }
    return '';
  } catch {
    return '';
  }
}

export function clampString(val, maxLen) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export async function sha256Hex(value) {
  const normalized = String(value || '').trim().toLowerCase();
  const encoded = new TextEncoder().encode(normalized);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function makeId(prefix = 'af') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '')}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function makePairKey(uidA, uidB) {
  return [uidA, uidB].sort().join('_');
}

export function timestampToMs(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  if (ts instanceof Date) return ts.getTime();
  return 0;
}

export function subscribeAuth(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signInWithEmail(email, password) {
  const normalized = email.trim().toLowerCase();
  return signInWithEmailAndPassword(auth, normalized, password);
}

export async function signOutAccount() {
  return signOut(auth);
}

export async function checkEmailBlocked(email) {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  const emailHash = await sha256Hex(normalized);
  const path = `blocked_emails/${emailHash}`;
  try {
    const snap = await getDoc(doc(db, 'blocked_emails', emailHash));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getPlatformStats() {
  const path = 'counters/platform';
  try {
    const snap = await getDoc(doc(db, 'counters', 'platform'));
    if (!snap.exists()) {
      return {
        nextMaritalSeq: 1000,
        Total_Users: 0,
        Active_Users: 0,
        Total_Advertisements: 0,
        Active_Advertisements: 0,
        Total_Proposals: 0,
        Active_Commitments: 0,
      };
    }
    return snap.data();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribePlatformStats(onData) {
  const fallback = {
    nextMaritalSeq: 1000,
    Total_Users: 0,
    Active_Users: 0,
    Total_Advertisements: 0,
    Active_Advertisements: 0,
    Total_Proposals: 0,
    Active_Commitments: 0,
  };
  if (!db) {
    onData(fallback);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'counters', 'platform'),
    (snap) => {
      onData(snap.exists() ? snap.data() : fallback);
    },
    (error) => {
      console.warn('Unable to subscribe to platform counters:', error?.message || error);
      onData(fallback);
    }
  );
}

export async function getMyProfile(uid) {
  if (!uid) return null;
  const path = `profiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'profiles', uid));
    return snap.exists() ? snap.data() : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getMyPrivateAccount(uid) {
  if (!uid) return null;
  const path = `users_private/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users_private', uid));
    return snap.exists() ? snap.data() : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getProfileContact(uid) {
  if (!uid || !auth.currentUser) return '';
  const path = `profile_contacts/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'profile_contacts', uid));
    return snap.exists() ? snap.data().Contact_Info || '' : '';
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function registerAccountAndProfile(payload, useCurrentAuthUser = false) {
  const normalizedEmail = clampString(payload.Registered_Email, 254).toLowerCase();
  if (!normalizedEmail) {
    throw new Error('A valid registered email address is required.');
  }

  const isBlocked = await checkEmailBlocked(normalizedEmail);
  if (isBlocked) {
    throw new Error('This email address belongs to a deleted account and cannot be re-registered.');
  }

  let user = auth.currentUser;
  if (!useCurrentAuthUser || !user) {
    if (!payload.Password || payload.Password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, payload.Password);
    user = cred.user;
  }

  const uid = user.uid;
  const emailHash = await sha256Hex(normalizedEmail);
  const answerHash = await sha256Hex(payload.Security_Answer);

  const gender = payload.Gender === 'Female' ? 'Female' : 'Male';
  const maxCommitments = gender === 'Male' ? 4 : 1;
  const ageNum = Math.min(120, Math.max(18, Math.floor(Number(payload.Age) || 18)));
  const intention =
    payload.Profile_Intention === 'Seeking Right Owned to be Married'
      ? 'Seeking Right Owned to be Married'
      : 'Seeking Marriage';
  const videoType = ['auto', 'youtube', 'youtube_short', 'video', ''].includes(payload.Video_Type)
    ? payload.Video_Type
    : 'auto';

  const counterRef = doc(db, 'counters', 'platform');
  const blockedRef = doc(db, 'blocked_emails', emailHash);
  const profileRef = doc(db, 'profiles', uid);
  const contactRef = doc(db, 'profile_contacts', uid);
  const privateRef = doc(db, 'users_private', uid);
  const recoveryRef = doc(db, 'recovery_challenges', emailHash);

  try {
    const createdProfile = await runTransaction(db, async (tx) => {
      const [counterSnap, blockedSnap, profileSnap] = await Promise.all([
        tx.get(counterRef),
        tx.get(blockedRef),
        tx.get(profileRef),
      ]);

      if (blockedSnap.exists()) {
        throw new Error('This email address is permanently blocked from registration.');
      }
      if (profileSnap.exists()) {
        throw new Error('An account profile already exists for this user.');
      }

      const currentCounters = counterSnap.exists()
        ? counterSnap.data()
        : {
            nextMaritalSeq: 1000,
            Total_Users: 0,
            Active_Users: 0,
            Total_Advertisements: 0,
            Active_Advertisements: 0,
            Total_Proposals: 0,
            Active_Commitments: 0,
          };

      const nextSeq = Number(currentCounters.nextMaritalSeq || 1000) + 1;
      const maritalStatusId = `AF-${nextSeq}`;

      const profileDoc = {
        uid,
        Marital_Status_ID: maritalStatusId,
        Full_Name: clampString(payload.Full_Name, 120),
        Gender: gender,
        Profile_Intention: intention,
        Age: ageNum,
        Nationality: clampString(payload.Nationality, 80),
        Belief: clampString(payload.Belief, 80),
        Country: clampString(payload.Country, 80),
        City: clampString(payload.City, 80),
        Contact_Process: clampString(payload.Contact_Process, 500),
        Who_They_Are: clampString(payload.Who_They_Are, 2000),
        Past_Life: clampString(payload.Past_Life, 2000),
        Looking_For: clampString(payload.Looking_For, 2000),
        Marriage_Condition: clampString(payload.Marriage_Condition, 2000),
        Picture_Link: sanitizeHttpUrl(payload.Picture_Link),
        Video_Link: sanitizeHttpUrl(payload.Video_Link),
        Video_Type: payload.Video_Link ? videoType || 'auto' : '',
        Account_Status: 'Active',
        Search_Visible: true,
        Max_Commitments: maxCommitments,
        Active_Commitments: 0,
        Ended_Commitments: 0,
        lastCommitmentId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const contactDoc = {
        uid,
        Contact_Info: clampString(payload.Contact_Info, 500) || 'Contact via platform proposal',
        updatedAt: serverTimestamp(),
      };

      const privateDoc = {
        uid,
        Registered_Email: normalizedEmail,
        emailHash,
        Security_Question: clampString(payload.Security_Question, 300),
        Security_Answer_Hash: answerHash,
        Account_Status: 'Active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const recoveryDoc = {
        uid,
        emailHash,
        Security_Question: clampString(payload.Security_Question, 300),
        Security_Answer_Hash: answerHash,
        updatedAt: serverTimestamp(),
      };

      const nextCounterDoc = {
        nextMaritalSeq: nextSeq,
        Total_Users: Number(currentCounters.Total_Users || 0) + 1,
        Active_Users: Number(currentCounters.Active_Users || 0) + 1,
        Total_Advertisements: Number(currentCounters.Total_Advertisements || 0),
        Active_Advertisements: Number(currentCounters.Active_Advertisements || 0),
        Total_Proposals: Number(currentCounters.Total_Proposals || 0),
        Active_Commitments: Number(currentCounters.Active_Commitments || 0),
        updatedAt: serverTimestamp(),
      };

      tx.set(counterRef, nextCounterDoc);
      tx.set(profileRef, profileDoc);
      tx.set(contactRef, contactDoc);
      tx.set(privateRef, privateDoc);
      tx.set(recoveryRef, recoveryDoc);

      return profileDoc;
    });

    return createdProfile;
  } catch (error) {
    if (error instanceof Error && !error.message.includes('blocked') && !error.message.includes('already exists')) {
      handleFirestoreError(error, OperationType.WRITE, `profiles/${uid}`);
    }
    throw error;
  }
}

export async function updateProfileDetails(uid, updates) {
  if (!uid || !auth.currentUser || auth.currentUser.uid !== uid) {
    throw new Error('Authentication required to update your profile.');
  }

  const profileRef = doc(db, 'profiles', uid);
  const contactRef = doc(db, 'profile_contacts', uid);

  try {
    await runTransaction(db, async (tx) => {
      const [profileSnap, contactSnap] = await Promise.all([
        tx.get(profileRef),
        tx.get(contactRef),
      ]);

      if (!profileSnap.exists()) {
        throw new Error('Profile not found.');
      }
      const existing = profileSnap.data();
      if (existing.Account_Status !== 'Active') {
        throw new Error('Deleted profiles cannot be edited.');
      }

      const nextGender = updates.Gender === 'Female' ? 'Female' : 'Male';
      const nextMaxCommitments = nextGender === 'Male' ? 4 : 1;
      if (existing.Active_Commitments > nextMaxCommitments) {
        throw new Error('Cannot reduce commitment capacity below current active commitments.');
      }

      const nextAge = Math.min(120, Math.max(18, Math.floor(Number(updates.Age) || existing.Age)));
      const nextIntention =
        updates.Profile_Intention === 'Seeking Right Owned to be Married'
          ? 'Seeking Right Owned to be Married'
          : 'Seeking Marriage';
      const cleanVideoLink = sanitizeHttpUrl(updates.Video_Link);
      const nextVideoType = cleanVideoLink
        ? ['auto', 'youtube', 'youtube_short', 'video'].includes(updates.Video_Type)
          ? updates.Video_Type
          : 'auto'
        : '';

      // Full_Name, City, Registered_Email, Marital_Status_ID are strictly locked and omitted from mutations
      tx.update(profileRef, {
        Gender: nextGender,
        Profile_Intention: nextIntention,
        Age: nextAge,
        Nationality: clampString(updates.Nationality, 80) || existing.Nationality,
        Belief: clampString(updates.Belief, 80) || existing.Belief,
        Country: clampString(updates.Country, 80) || existing.Country,
        Contact_Process: clampString(updates.Contact_Process, 500) || existing.Contact_Process,
        Who_They_Are: clampString(updates.Who_They_Are, 2000) || existing.Who_They_Are,
        Past_Life: clampString(updates.Past_Life, 2000),
        Looking_For: clampString(updates.Looking_For, 2000) || existing.Looking_For,
        Marriage_Condition: clampString(updates.Marriage_Condition, 2000),
        Picture_Link: sanitizeHttpUrl(updates.Picture_Link),
        Video_Link: cleanVideoLink,
        Video_Type: nextVideoType,
        Max_Commitments: nextMaxCommitments,
        Search_Visible: existing.Active_Commitments < nextMaxCommitments,
        updatedAt: serverTimestamp(),
      });

      const nextContactInfo = clampString(updates.Contact_Info, 500);
      if (nextContactInfo) {
        if (contactSnap.exists()) {
          tx.update(contactRef, {
            Contact_Info: nextContactInfo,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(contactRef, {
            uid,
            Contact_Info: nextContactInfo,
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `profiles/${uid}`);
  }
}

export async function getRecoveryQuestionByEmail(email) {
  const normalized = clampString(email, 254).toLowerCase();
  if (!normalized) throw new Error('Enter your registered email address.');
  const emailHash = await sha256Hex(normalized);
  const path = `recovery_challenges/${emailHash}`;
  try {
    const snap = await getDoc(doc(db, 'recovery_challenges', emailHash));
    if (!snap.exists()) {
      throw new Error('No recovery question found for that email address.');
    }
    return snap.data().Security_Question;
  } catch (error) {
    if (error instanceof Error && error.message.includes('No recovery question')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function verifySecurityAnswerAndSendReset(email, answer) {
  const normalized = clampString(email, 254).toLowerCase();
  const emailHash = await sha256Hex(normalized);
  const answerHash = await sha256Hex(answer);
  const path = `recovery_challenges/${emailHash}`;
  try {
    const snap = await getDoc(doc(db, 'recovery_challenges', emailHash));
    if (!snap.exists()) {
      throw new Error('Account recovery record not found.');
    }
    if (snap.data().Security_Answer_Hash !== answerHash) {
      throw new Error('The security answer does not match our records.');
    }
    await sendPasswordResetEmail(auth, normalized);
    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('does not match') || error.message.includes('not found'))
    ) {
      throw error;
    }
    throw error;
  }
}

export async function changeSignedInPassword(newPassword) {
  if (!auth.currentUser) {
    throw new Error('Sign in required before changing password.');
  }
  if (!newPassword || newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters.');
  }
  await updatePassword(auth.currentUser, newPassword);
}

export async function updateSecurityQuestionAndAnswer(uid, registeredEmail, question, answer) {
  if (!uid || !auth.currentUser || auth.currentUser.uid !== uid) {
    throw new Error('Authentication required.');
  }
  const emailHash = await sha256Hex(registeredEmail.trim().toLowerCase());
  const answerHash = await sha256Hex(answer);
  const cleanQuestion = clampString(question, 300);
  if (cleanQuestion.length < 3 || !answer.trim()) {
    throw new Error('Provide both a security question and answer.');
  }

  try {
    await runTransaction(db, async (tx) => {
      const privateRef = doc(db, 'users_private', uid);
      const recoveryRef = doc(db, 'recovery_challenges', emailHash);
      const [privSnap, recSnap] = await Promise.all([tx.get(privateRef), tx.get(recoveryRef)]);
      if (!privSnap.exists()) throw new Error('Account security record not found.');

      tx.update(privateRef, {
        Security_Question: cleanQuestion,
        Security_Answer_Hash: answerHash,
        updatedAt: serverTimestamp(),
      });

      if (recSnap.exists()) {
        tx.update(recoveryRef, {
          Security_Question: cleanQuestion,
          Security_Answer_Hash: answerHash,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(recoveryRef, {
          uid,
          emailHash,
          Security_Question: cleanQuestion,
          Security_Answer_Hash: answerHash,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users_private/${uid}`);
  }
}

export async function fetchDiscoveryProfiles({ filters = {}, pageSize = 16, cursor = null } = {}) {
  if (!db) {
    return { items: [], nextCursor: null, hasMore: false };
  }
  const path = 'profiles';
  try {
    const constraints = [
      where('Account_Status', '==', 'Active'),
      where('Search_Visible', '==', true),
    ];

    if (cursor) {
      constraints.push(startAfter(cursor));
    }
    constraints.push(limit(pageSize));

    const q = query(collection(db, 'profiles'), ...constraints);
    const snap = await getDocs(q);
    const rawItems = snap.docs.map((d) => d.data());
    const nextCursor = snap.docs.length === pageSize ? snap.docs[snap.docs.length - 1] : null;

    const searchName = (filters.searchName || '').trim().toLowerCase();
    const nationality = (filters.nationality || '').trim().toLowerCase();
    const belief = (filters.belief || '').trim().toLowerCase();
    const country = (filters.country || '').trim().toLowerCase();
    const city = (filters.city || '').trim().toLowerCase();
    const minAge = filters.minAge ? Number(filters.minAge) : null;
    const maxAge = filters.maxAge ? Number(filters.maxAge) : null;

    const filtered = rawItems.filter((p) => {
      if (filters.intention && p.Profile_Intention !== filters.intention) return false;
      if (filters.gender && p.Gender !== filters.gender) return false;
      if (minAge !== null && !Number.isNaN(minAge) && p.Age < minAge) return false;
      if (maxAge !== null && !Number.isNaN(maxAge) && p.Age > maxAge) return false;
      if (searchName && !p.Full_Name.toLowerCase().includes(searchName) && !p.Marital_Status_ID.toLowerCase().includes(searchName)) {
        return false;
      }
      if (nationality && !p.Nationality.toLowerCase().includes(nationality)) return false;
      if (belief && !p.Belief.toLowerCase().includes(belief)) return false;
      if (country && !p.Country.toLowerCase().includes(country)) return false;
      if (city && !p.City.toLowerCase().includes(city)) return false;
      return true;
    });

    return {
      items: filtered,
      rawCount: rawItems.length,
      nextCursor,
      hasMore: snap.docs.length === pageSize,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function sendProposal({ senderUid, receiverUid, intention, message }) {
  if (!auth.currentUser || auth.currentUser.uid !== senderUid) {
    throw new Error('You must be signed in to send a proposal.');
  }
  if (senderUid === receiverUid) {
    throw new Error('You cannot send a proposal to yourself.');
  }
  const cleanMsg = clampString(message, 3000);
  if (cleanMsg.length < 5) {
    throw new Error('Please write a respectful proposal message (at least 5 characters).');
  }

  const proposalId = makeId('prop');
  const proposalRef = doc(db, 'proposals', proposalId);
  const senderRef = doc(db, 'profiles', senderUid);
  const receiverRef = doc(db, 'profiles', receiverUid);
  const counterRef = doc(db, 'counters', 'platform');

  try {
    await runTransaction(db, async (tx) => {
      const [senderSnap, receiverSnap, counterSnap] = await Promise.all([
        tx.get(senderRef),
        tx.get(receiverRef),
        tx.get(counterRef),
      ]);

      if (!senderSnap.exists() || senderSnap.data().Account_Status !== 'Active') {
        throw new Error('Complete your own active profile before sending proposals.');
      }
      if (!receiverSnap.exists() || receiverSnap.data().Account_Status !== 'Active') {
        throw new Error('This member profile is no longer active.');
      }

      const sender = senderSnap.data();
      const receiver = receiverSnap.data();

      if (sender.Active_Commitments >= sender.Max_Commitments) {
        throw new Error('You have reached your maximum active commitments.');
      }
      if (receiver.Active_Commitments >= receiver.Max_Commitments) {
        throw new Error('This member is currently at maximum commitment capacity.');
      }

      const currentCounters = counterSnap.exists()
        ? counterSnap.data()
        : {
            nextMaritalSeq: 1000,
            Total_Users: 0,
            Active_Users: 0,
            Total_Advertisements: 0,
            Active_Advertisements: 0,
            Total_Proposals: 0,
            Active_Commitments: 0,
          };

      const chosenIntention =
        intention === 'Seeking Right Owned to be Married'
          ? 'Seeking Right Owned to be Married'
          : 'Seeking Marriage';

      tx.set(proposalRef, {
        proposalId,
        senderUid,
        senderName: sender.Full_Name,
        senderMaritalId: sender.Marital_Status_ID,
        receiverUid,
        receiverName: receiver.Full_Name,
        receiverMaritalId: receiver.Marital_Status_ID,
        participants: [senderUid, receiverUid],
        intention: chosenIntention,
        message: cleanMsg,
        status: 'Pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(counterRef, {
        nextMaritalSeq: Number(currentCounters.nextMaritalSeq || 1000),
        Total_Users: Number(currentCounters.Total_Users || 0),
        Active_Users: Number(currentCounters.Active_Users || 0),
        Total_Advertisements: Number(currentCounters.Total_Advertisements || 0),
        Active_Advertisements: Number(currentCounters.Active_Advertisements || 0),
        Total_Proposals: Number(currentCounters.Total_Proposals || 0) + 1,
        Active_Commitments: Number(currentCounters.Active_Commitments || 0),
        updatedAt: serverTimestamp(),
      });
    });
    return proposalId;
  } catch (error) {
    if (error instanceof Error && (error.message.includes('active') || error.message.includes('maximum'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `proposals/${proposalId}`);
  }
}

export async function respondToProposal(proposalId, action) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required.');

  const proposalRef = doc(db, 'proposals', proposalId);

  try {
    await runTransaction(db, async (tx) => {
      const propSnap = await tx.get(proposalRef);
      if (!propSnap.exists()) throw new Error('Proposal not found.');
      const prop = propSnap.data();

      if (prop.status !== 'Pending') {
        throw new Error('This proposal has already been finalized.');
      }

      if (action === 'Cancelled') {
        if (prop.senderUid !== uid) throw new Error('Only the sender can cancel this proposal.');
        tx.update(proposalRef, {
          status: 'Cancelled',
          updatedAt: serverTimestamp(),
        });
        return;
      }

      if (action === 'Rejected') {
        if (prop.receiverUid !== uid) throw new Error('Only the recipient can reject this proposal.');
        tx.update(proposalRef, {
          status: 'Rejected',
          updatedAt: serverTimestamp(),
        });
        return;
      }

      if (action === 'Accepted') {
        if (prop.receiverUid !== uid) throw new Error('Only the recipient can accept this proposal.');

        const senderRef = doc(db, 'profiles', prop.senderUid);
        const receiverRef = doc(db, 'profiles', prop.receiverUid);
        const pairKey = makePairKey(prop.senderUid, prop.receiverUid);
        const pairRef = doc(db, 'active_commitment_pairs', pairKey);
        const counterRef = doc(db, 'counters', 'platform');
        const commitmentId = makeId('cmt');
        const commitmentRef = doc(db, 'commitments', commitmentId);

        const [senderSnap, receiverSnap, pairSnap, counterSnap] = await Promise.all([
          tx.get(senderRef),
          tx.get(receiverRef),
          tx.get(pairRef),
          tx.get(counterRef),
        ]);

        if (pairSnap.exists()) {
          throw new Error('An active commitment already exists between these two members.');
        }
        if (!senderSnap.exists() || !receiverSnap.exists()) {
          throw new Error('One of the member profiles no longer exists.');
        }

        const sender = senderSnap.data();
        const receiver = receiverSnap.data();

        if (sender.Account_Status !== 'Active' || receiver.Account_Status !== 'Active') {
          throw new Error('Both members must have active accounts to begin a commitment.');
        }
        if (sender.Active_Commitments >= sender.Max_Commitments) {
          throw new Error(`${sender.Full_Name} has reached maximum active commitments (${sender.Max_Commitments}).`);
        }
        if (receiver.Active_Commitments >= receiver.Max_Commitments) {
          throw new Error(`${receiver.Full_Name} has reached maximum active commitments (${receiver.Max_Commitments}).`);
        }

        const currentCounters = counterSnap.exists()
          ? counterSnap.data()
          : {
              nextMaritalSeq: 1000,
              Total_Users: 0,
              Active_Users: 0,
              Total_Advertisements: 0,
              Active_Advertisements: 0,
              Total_Proposals: 0,
              Active_Commitments: 0,
            };

        const senderNextActive = Number(sender.Active_Commitments || 0) + 1;
        const receiverNextActive = Number(receiver.Active_Commitments || 0) + 1;

        tx.update(proposalRef, {
          status: 'Accepted',
          updatedAt: serverTimestamp(),
        });

        tx.set(commitmentRef, {
          commitmentId,
          proposalId,
          partnerAUid: prop.senderUid,
          partnerAName: sender.Full_Name,
          partnerAMaritalId: sender.Marital_Status_ID,
          partnerBUid: prop.receiverUid,
          partnerBName: receiver.Full_Name,
          partnerBMaritalId: receiver.Marital_Status_ID,
          participants: [prop.senderUid, prop.receiverUid],
          intention: prop.intention,
          status: 'Active',
          startedAt: serverTimestamp(),
          endedAt: null,
          endedBy: null,
          updatedAt: serverTimestamp(),
        });

        tx.set(pairRef, {
          pairKey,
          commitmentId,
          participants: [prop.senderUid, prop.receiverUid],
          createdAt: serverTimestamp(),
        });

        tx.update(senderRef, {
          Active_Commitments: senderNextActive,
          Ended_Commitments: Number(sender.Ended_Commitments || 0),
          Search_Visible: senderNextActive < sender.Max_Commitments,
          lastCommitmentId: commitmentId,
          updatedAt: serverTimestamp(),
        });

        tx.update(receiverRef, {
          Active_Commitments: receiverNextActive,
          Ended_Commitments: Number(receiver.Ended_Commitments || 0),
          Search_Visible: receiverNextActive < receiver.Max_Commitments,
          lastCommitmentId: commitmentId,
          updatedAt: serverTimestamp(),
        });

        tx.set(counterRef, {
          nextMaritalSeq: Number(currentCounters.nextMaritalSeq || 1000),
          Total_Users: Number(currentCounters.Total_Users || 0),
          Active_Users: Number(currentCounters.Active_Users || 0),
          Total_Advertisements: Number(currentCounters.Total_Advertisements || 0),
          Active_Advertisements: Number(currentCounters.Active_Advertisements || 0),
          Total_Proposals: Number(currentCounters.Total_Proposals || 0),
          Active_Commitments: Number(currentCounters.Active_Commitments || 0) + 1,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('commitment') ||
        error.message.includes('finalized') ||
        error.message.includes('Only the'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `proposals/${proposalId}`);
  }
}

export async function endCommitment(commitmentId) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required.');

  const commitmentRef = doc(db, 'commitments', commitmentId);

  try {
    await runTransaction(db, async (tx) => {
      const cSnap = await tx.get(commitmentRef);
      if (!cSnap.exists()) throw new Error('Commitment record not found.');
      const c = cSnap.data();

      if (c.status !== 'Active') {
        throw new Error('This commitment has already ended.');
      }
      if (!c.participants.includes(uid)) {
        throw new Error('Only participating partners can end this commitment.');
      }

      const partnerARef = doc(db, 'profiles', c.partnerAUid);
      const partnerBRef = doc(db, 'profiles', c.partnerBUid);
      const pairKey = makePairKey(c.partnerAUid, c.partnerBUid);
      const pairRef = doc(db, 'active_commitment_pairs', pairKey);
      const counterRef = doc(db, 'counters', 'platform');

      const [aSnap, bSnap, pairSnap, counterSnap] = await Promise.all([
        tx.get(partnerARef),
        tx.get(partnerBRef),
        tx.get(pairRef),
        tx.get(counterRef),
      ]);

      tx.update(commitmentRef, {
        status: 'Not Committed Anymore',
        endedAt: serverTimestamp(),
        endedBy: uid,
        updatedAt: serverTimestamp(),
      });

      if (pairSnap.exists()) {
        tx.delete(pairRef);
      }

      if (aSnap.exists()) {
        const aData = aSnap.data();
        const nextActiveA = Math.max(0, Number(aData.Active_Commitments || 0) - 1);
        tx.update(partnerARef, {
          Active_Commitments: nextActiveA,
          Ended_Commitments: Number(aData.Ended_Commitments || 0) + 1,
          Search_Visible: aData.Account_Status === 'Active' && nextActiveA < aData.Max_Commitments,
          lastCommitmentId: commitmentId,
          updatedAt: serverTimestamp(),
        });
      }

      if (bSnap.exists()) {
        const bData = bSnap.data();
        const nextActiveB = Math.max(0, Number(bData.Active_Commitments || 0) - 1);
        tx.update(partnerBRef, {
          Active_Commitments: nextActiveB,
          Ended_Commitments: Number(bData.Ended_Commitments || 0) + 1,
          Search_Visible: bData.Account_Status === 'Active' && nextActiveB < bData.Max_Commitments,
          lastCommitmentId: commitmentId,
          updatedAt: serverTimestamp(),
        });
      }

      if (counterSnap.exists()) {
        const currentCounters = counterSnap.data();
        tx.update(counterRef, {
          Active_Commitments: Math.max(0, Number(currentCounters.Active_Commitments || 0) - 1),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('already ended')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `commitments/${commitmentId}`);
  }
}

export async function fetchMyProposals(uid, pageSize = 16, cursor = null) {
  if (!uid || !auth.currentUser) return { items: [], nextCursor: null, hasMore: false };
  const path = 'proposals';
  try {
    const constraints = [where('participants', 'array-contains', uid)];
    if (cursor) constraints.push(startAfter(cursor));
    constraints.push(limit(pageSize));
    const snap = await getDocs(query(collection(db, 'proposals'), ...constraints));
    const items = snap.docs
      .map((d) => d.data())
      .sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
    const nextCursor = snap.docs.length === pageSize ? snap.docs[snap.docs.length - 1] : null;
    return { items, nextCursor, hasMore: snap.docs.length === pageSize };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyCommitments(uid, pageSize = 16, cursor = null) {
  if (!uid || !auth.currentUser) return { items: [], nextCursor: null, hasMore: false };
  const path = 'commitments';
  try {
    const constraints = [where('participants', 'array-contains', uid)];
    if (cursor) constraints.push(startAfter(cursor));
    constraints.push(limit(pageSize));
    const snap = await getDocs(query(collection(db, 'commitments'), ...constraints));
    const items = snap.docs
      .map((d) => d.data())
      .sort((a, b) => timestampToMs(b.startedAt) - timestampToMs(a.startedAt));
    const nextCursor = snap.docs.length === pageSize ? snap.docs[snap.docs.length - 1] : null;
    return { items, nextCursor, hasMore: snap.docs.length === pageSize };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchActiveAdvertisements(pageSize = 100, cursor = null) {
  if (!db) {
    return { items: [], nextCursor: null, hasMore: false };
  }
  const path = 'advertisements';
  try {
    const constraints = [where('Ad_Status', '==', 'Active')];
    if (cursor) constraints.push(startAfter(cursor));
    constraints.push(limit(pageSize));
    const snap = await getDocs(query(collection(db, 'advertisements'), ...constraints));
    const now = Date.now();
    const activeItems = [];
    const expiredOwnedIds = [];

    for (const d of snap.docs) {
      const ad = d.data();
      const endMs = timestampToMs(ad.End_Date);
      if (endMs > 0 && now > endMs) {
        if (auth.currentUser && ad.ownerUid === auth.currentUser.uid) {
          expiredOwnedIds.push(ad.adId);
        }
      } else {
        activeItems.push(ad);
      }
    }

    // Automatically transition owner's expired ads if encountered
    for (const adId of expiredOwnedIds) {
      expireAdvertisement(adId).catch(() => {});
    }

    activeItems.sort((a, b) => timestampToMs(b.Start_Date) - timestampToMs(a.Start_Date));
    const nextCursor = snap.docs.length === pageSize ? snap.docs[snap.docs.length - 1] : null;
    return { items: activeItems, nextCursor, hasMore: snap.docs.length === pageSize };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyAdvertisements(uid) {
  if (!uid || !auth.currentUser) return [];
  const path = 'advertisements';
  try {
    const snap = await getDocs(
      query(collection(db, 'advertisements'), where('ownerUid', '==', uid), limit(50))
    );
    return snap.docs
      .map((d) => d.data())
      .sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function publishAdvertisement({
  ownerProfile,
  targetProfileUid,
  title,
  note,
  mediaType,
  mediaUrl,
  paypalTransactionRef = '',
  amountUsd = 20,
}) {
  const uid = auth.currentUser?.uid;
  if (!uid || !ownerProfile || ownerProfile.uid !== uid) {
    throw new Error('Sign in with an active profile before publishing a sponsored card.');
  }

  const cleanRef =
    clampString(paypalTransactionRef, 120) ||
    `AUTO-PP-${Date.now().toString(36).toUpperCase()}`;

  const adId = makeId('ad');
  const adRef = doc(db, 'advertisements', adId);
  const counterRef = doc(db, 'counters', 'platform');
  const nowMs = Date.now();
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  const parsedAmount = Math.max(1, Number(amountUsd) || 20);

  try {
    await runTransaction(db, async (tx) => {
      const counterSnap = await tx.get(counterRef);
      const currentCounters = counterSnap.exists()
        ? counterSnap.data()
        : {
            nextMaritalSeq: 1000,
            Total_Users: 0,
            Active_Users: 0,
            Total_Advertisements: 0,
            Active_Advertisements: 0,
            Total_Proposals: 0,
            Active_Commitments: 0,
          };

      const validMediaType = ['auto', 'youtube', 'youtube_short', 'video', 'image'].includes(mediaType)
        ? mediaType
        : 'auto';

      tx.set(adRef, {
        adId,
        ownerUid: uid,
        targetProfileUid: clampString(targetProfileUid, 128) || uid,
        advertiserName: ownerProfile.Full_Name,
        advertiserMaritalId: ownerProfile.Marital_Status_ID,
        title: clampString(title, 160),
        note: clampString(note, 1000),
        mediaType: validMediaType,
        mediaUrl: sanitizeHttpUrl(mediaUrl),
        paypalTransactionRef: cleanRef,
        amountUsd: parsedAmount,
        Start_Date: Timestamp.fromMillis(nowMs),
        End_Date: Timestamp.fromMillis(nowMs + thirtyDaysMs),
        Ad_Status: 'Active',
        reportedBy: null,
        reportReason: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(counterRef, {
        nextMaritalSeq: Number(currentCounters.nextMaritalSeq || 1000),
        Total_Users: Number(currentCounters.Total_Users || 0),
        Active_Users: Number(currentCounters.Active_Users || 0),
        Total_Advertisements: Number(currentCounters.Total_Advertisements || 0) + 1,
        Active_Advertisements: Number(currentCounters.Active_Advertisements || 0) + 1,
        Total_Proposals: Number(currentCounters.Total_Proposals || 0),
        Active_Commitments: Number(currentCounters.Active_Commitments || 0),
        updatedAt: serverTimestamp(),
      });
    });

    return adId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `advertisements/${adId}`);
  }
}

export async function expireAdvertisement(adId) {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const adRef = doc(db, 'advertisements', adId);
  const counterRef = doc(db, 'counters', 'platform');
  try {
    await runTransaction(db, async (tx) => {
      const [adSnap, counterSnap] = await Promise.all([tx.get(adRef), tx.get(counterRef)]);
      if (!adSnap.exists()) return;
      const ad = adSnap.data();
      if (ad.ownerUid !== uid || ad.Ad_Status !== 'Active') return;

      tx.update(adRef, {
        Ad_Status: 'Expired',
        updatedAt: serverTimestamp(),
      });
      if (counterSnap.exists()) {
        const currentCounters = counterSnap.data();
        tx.update(counterRef, {
          Active_Advertisements: Math.max(0, Number(currentCounters.Active_Advertisements || 0) - 1),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `advertisements/${adId}`);
  }
}

export async function reportAdvertisement(adId, reason, details = '') {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Please sign in to report a violating advertisement.');
  }
  const allowedReasons = ['Nudity', 'Sexual Content', 'Profanity / Bad Language'];
  if (!allowedReasons.includes(reason)) {
    throw new Error('Please select a valid violation reason.');
  }

  const reportId = `${adId}_${uid}`;
  const adRef = doc(db, 'advertisements', adId);
  const reportRef = doc(db, 'reports', reportId);
  const counterRef = doc(db, 'counters', 'platform');

  try {
    await runTransaction(db, async (tx) => {
      const [adSnap, reportSnap, counterSnap] = await Promise.all([
        tx.get(adRef),
        tx.get(reportRef),
        tx.get(counterRef),
      ]);

      if (!adSnap.exists()) throw new Error('Advertisement not found.');
      const ad = adSnap.data();
      if (ad.Ad_Status !== 'Active') {
        throw new Error('This advertisement has already been removed.');
      }

      if (!reportSnap.exists()) {
        tx.set(reportRef, {
          reportId,
          adId,
          reporterUid: uid,
          reason,
          details: clampString(details, 1000),
          createdAt: serverTimestamp(),
        });
      }

      tx.update(adRef, {
        Ad_Status: 'Reported_Removed',
        reportedBy: uid,
        reportReason: reason,
        updatedAt: serverTimestamp(),
      });

      if (counterSnap.exists()) {
        const currentCounters = counterSnap.data();
        tx.update(counterRef, {
          Active_Advertisements: Math.max(0, Number(currentCounters.Active_Advertisements || 0) - 1),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('already been removed')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `advertisements/${adId}`);
  }
}

export async function deleteUserAccount(uid) {
  if (!uid || !auth.currentUser || auth.currentUser.uid !== uid) {
    throw new Error('Sign in required to delete your account.');
  }

  const adsSnap = await getDocs(
    query(
      collection(db, 'advertisements'),
      where('ownerUid', '==', uid),
      where('Ad_Status', '==', 'Active'),
      limit(100)
    )
  );
  const activeAdRefs = adsSnap.docs.map((d) => doc(db, 'advertisements', d.id));

  const profileRef = doc(db, 'profiles', uid);
  const privateRef = doc(db, 'users_private', uid);
  const counterRef = doc(db, 'counters', 'platform');

  try {
    await runTransaction(db, async (tx) => {
      const [profileSnap, privateSnap, counterSnap, ...adSnaps] = await Promise.all([
        tx.get(profileRef),
        tx.get(privateRef),
        tx.get(counterRef),
        ...activeAdRefs.map((r) => tx.get(r)),
      ]);

      if (!profileSnap.exists() || !privateSnap.exists()) {
        throw new Error('Account records not found.');
      }
      const profile = profileSnap.data();
      const priv = privateSnap.data();

      const blockedRef = doc(db, 'blocked_emails', priv.emailHash);
      const activeAdsToDeactivate = adSnaps.filter(
        (s) => s.exists() && s.data().Ad_Status === 'Active'
      );

      tx.update(profileRef, {
        Full_Name: 'Former Member',
        City: 'Withheld',
        Country: 'Withheld',
        Nationality: 'Withheld',
        Belief: 'Withheld',
        Contact_Process: 'Unavailable',
        Who_They_Are: 'Account deleted',
        Past_Life: '',
        Looking_For: '',
        Marriage_Condition: '',
        Picture_Link: '',
        Video_Link: '',
        Video_Type: '',
        Account_Status: 'Deleted',
        Search_Visible: false,
        updatedAt: serverTimestamp(),
      });

      tx.update(privateRef, {
        Account_Status: 'Deleted',
        updatedAt: serverTimestamp(),
      });

      tx.set(blockedRef, {
        uid,
        emailHash: priv.emailHash,
        blockedAt: serverTimestamp(),
      });

      for (const adSnap of activeAdsToDeactivate) {
        tx.update(adSnap.ref, {
          Ad_Status: 'Expired',
          updatedAt: serverTimestamp(),
        });
      }

      if (counterSnap.exists()) {
        const currentCounters = counterSnap.data();
        const wasActive = profile.Account_Status === 'Active';
        tx.update(counterRef, {
          Active_Users: wasActive
            ? Math.max(0, Number(currentCounters.Active_Users || 0) - 1)
            : Number(currentCounters.Active_Users || 0),
          Active_Advertisements: Math.max(
            0,
            Number(currentCounters.Active_Advertisements || 0) - activeAdsToDeactivate.length
          ),
          updatedAt: serverTimestamp(),
        });
      }
    });

    await signOut(auth);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `profiles/${uid}`);
  }
}

// -----------------------------------------------------------------------------
// Admin RBAC, PayPal Configuration & Moderation
// -----------------------------------------------------------------------------

export const PRIMARY_ADMIN_EMAIL = (import.meta.env.VITE_PRIMARY_ADMIN_EMAIL || '')
  .trim()
  .toLowerCase();

// SHA-256 hash of primary admin email (matches firestore.rules without exposing email in public repo)
const PRIMARY_ADMIN_EMAIL_HASH =
  'b8e5e816568bf42d1a9bede52dcb6652facda89cc688d26da77bb0594d636a2e';
const DEPRECATED_100_BUTTON_ID = 'HZV945S8NXFGU';

async function isPrimaryAdminEmailMatch(email) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return false;
  if (PRIMARY_ADMIN_EMAIL && normalized === PRIMARY_ADMIN_EMAIL) return true;
  try {
    return (await sha256Hex(normalized)) === PRIMARY_ADMIN_EMAIL_HASH;
  } catch {
    return false;
  }
}

const envButtonId = (import.meta.env.VITE_PAYPAL_HOSTED_BUTTON_ID || '').trim();
const envClientId = (import.meta.env.VITE_PAYPAL_CLIENT_ID || '').trim();
const envCurrency = (import.meta.env.VITE_PAYPAL_CURRENCY || 'USD').trim().toUpperCase();
const envAmountUsd = Math.max(1, Number(import.meta.env.VITE_PAYPAL_AMOUNT_USD) || 20);
const envCheckoutUrl =
  (import.meta.env.VITE_PAYPAL_CHECKOUT_URL || '').trim() ||
  (envButtonId ? `https://www.paypal.com/ncp/payment/${encodeURIComponent(envButtonId)}` : '');

export const DEFAULT_PAYPAL_CONFIG = {
  hostedButtonId: envButtonId,
  sdkClientId: envClientId,
  currency: envCurrency,
  amountUsd: envAmountUsd,
  fallbackCheckoutUrl: envCheckoutUrl,
};

export async function checkIsAdmin() {
  if (!auth || !db) return false;
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) return false;
  const email = user.email.trim().toLowerCase();
  if (await isPrimaryAdminEmailMatch(email)) return true;
  try {
    const snap = await getDoc(doc(db, 'admins_by_email', email));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchAdminList() {
  const path = 'admins_by_email';
  try {
    const snap = await getDocs(query(collection(db, 'admins_by_email'), limit(50)));
    const rows = await Promise.all(
      snap.docs.map(async (d) => ({
        ...d.data(),
        isPrimary: await isPrimaryAdminEmailMatch(d.id),
      }))
    );
    const hasPrimary = PRIMARY_ADMIN_EMAIL
      ? rows.some((r) => r.email === PRIMARY_ADMIN_EMAIL || r.isPrimary)
      : rows.some((r) => r.isPrimary);
    const displayPrimary = PRIMARY_ADMIN_EMAIL || auth.currentUser?.email?.trim().toLowerCase() || '';
    if (displayPrimary && !hasPrimary && (await isPrimaryAdminEmailMatch(displayPrimary))) {
      rows.unshift({
        email: displayPrimary,
        addedBy: 'system',
        isPrimary: true,
      });
    }
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminByEmail(email) {
  const isAdm = await checkIsAdmin();
  if (!isAdm) throw new Error('Only authorized admins can add new administrators.');

  const normalized = clampString(email, 254).toLowerCase();
  if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new Error('Enter a valid email address.');
  }
  if (await isPrimaryAdminEmailMatch(normalized)) {
    throw new Error('This email is already the primary administrator.');
  }

  const path = `admins_by_email/${normalized}`;
  try {
    const ref = doc(db, 'admins_by_email', normalized);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      throw new Error('This email already has admin access.');
    }
    await setDoc(ref, {
      email: normalized,
      addedBy: auth.currentUser.email.trim().toLowerCase(),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    if (error instanceof Error && (error.message.includes('already') || error.message.includes('valid email'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeAdminByEmail(email) {
  const isAdm = await checkIsAdmin();
  if (!isAdm) throw new Error('Only authorized admins can remove administrators.');
  const normalized = clampString(email, 254).toLowerCase();
  if (await isPrimaryAdminEmailMatch(normalized)) {
    throw new Error('The primary admin account cannot be removed.');
  }
  const path = `admins_by_email/${normalized}`;
  try {
    await deleteDoc(doc(db, 'admins_by_email', normalized));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function normalizePayPalConfig(raw) {
  const merged = { ...DEFAULT_PAYPAL_CONFIG, ...(raw || {}) };

  // If environment secrets provide a new Hosted Button ID while Firestore still holds
  // empty or the deprecated $100 button ID, automatically supersede the stale ID.
  if (
    DEFAULT_PAYPAL_CONFIG.hostedButtonId &&
    (!merged.hostedButtonId ||
      (merged.hostedButtonId === DEPRECATED_100_BUTTON_ID &&
        DEFAULT_PAYPAL_CONFIG.hostedButtonId !== DEPRECATED_100_BUTTON_ID))
  ) {
    merged.hostedButtonId = DEFAULT_PAYPAL_CONFIG.hostedButtonId;
    if (DEFAULT_PAYPAL_CONFIG.sdkClientId) {
      merged.sdkClientId = DEFAULT_PAYPAL_CONFIG.sdkClientId;
    }
    merged.amountUsd = DEFAULT_PAYPAL_CONFIG.amountUsd;
    merged.currency = DEFAULT_PAYPAL_CONFIG.currency;
    merged.fallbackCheckoutUrl = DEFAULT_PAYPAL_CONFIG.fallbackCheckoutUrl;
  }

  if (DEFAULT_PAYPAL_CONFIG.sdkClientId && !merged.sdkClientId) {
    merged.sdkClientId = DEFAULT_PAYPAL_CONFIG.sdkClientId;
  }

  if (merged.hostedButtonId) {
    const ncpMatch = String(merged.fallbackCheckoutUrl || '').match(
      /\/ncp\/payment\/([A-Za-z0-9_-]+)/i
    );
    if (!merged.fallbackCheckoutUrl || (ncpMatch && ncpMatch[1] !== merged.hostedButtonId)) {
      merged.fallbackCheckoutUrl = `https://www.paypal.com/ncp/payment/${encodeURIComponent(
        merged.hostedButtonId
      )}`;
    }
  }
  return merged;
}

export async function getPayPalConfig() {
  if (!db) return DEFAULT_PAYPAL_CONFIG;
  try {
    const snap = await getDoc(doc(db, 'config', 'paypal'));
    return snap.exists() ? normalizePayPalConfig(snap.data()) : DEFAULT_PAYPAL_CONFIG;
  } catch {
    return DEFAULT_PAYPAL_CONFIG;
  }
}

export function subscribePayPalConfig(onData) {
  if (!db) {
    onData(DEFAULT_PAYPAL_CONFIG);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'config', 'paypal'),
    (snap) => {
      onData(snap.exists() ? normalizePayPalConfig(snap.data()) : DEFAULT_PAYPAL_CONFIG);
    },
    () => {
      onData(DEFAULT_PAYPAL_CONFIG);
    }
  );
}

export async function savePayPalConfig(nextConfig) {
  const isAdm = await checkIsAdmin();
  if (!isAdm) throw new Error('Admin privileges required to edit PayPal settings.');

  const hostedButtonId = clampString(nextConfig.hostedButtonId, 120);
  const sdkClientId = clampString(nextConfig.sdkClientId, 300);
  const currency = clampString(nextConfig.currency || 'USD', 10).toUpperCase();
  const amountUsd = Math.max(1, Number(nextConfig.amountUsd) || 20);
  let fallbackCheckoutUrl = sanitizeHttpUrl(nextConfig.fallbackCheckoutUrl);

  if (hostedButtonId.length < 3 || sdkClientId.length < 10) {
    throw new Error('Provide valid PayPal Hosted Button ID and SDK Client ID.');
  }

  const ncpMatch = fallbackCheckoutUrl.match(/\/ncp\/payment\/([A-Za-z0-9_-]+)/i);
  if (!fallbackCheckoutUrl || (ncpMatch && ncpMatch[1] !== hostedButtonId)) {
    fallbackCheckoutUrl = `https://www.paypal.com/ncp/payment/${encodeURIComponent(hostedButtonId)}`;
  }

  const path = 'config/paypal';
  try {
    await setDoc(doc(db, 'config', 'paypal'), {
      hostedButtonId,
      sdkClientId,
      currency,
      amountUsd,
      fallbackCheckoutUrl,
      updatedBy: auth.currentUser.email.trim().toLowerCase(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAdminReports() {
  const isAdm = await checkIsAdmin();
  if (!isAdm) throw new Error('Admin access required.');
  const path = 'reports';
  try {
    const snap = await getDocs(query(collection(db, 'reports'), limit(50)));
    return snap.docs
      .map((d) => d.data())
      .sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminAllAds() {
  const isAdm = await checkIsAdmin();
  if (!isAdm) throw new Error('Admin access required.');
  const path = 'advertisements';
  try {
    const snap = await getDocs(query(collection(db, 'advertisements'), limit(100)));
    return snap.docs
      .map((d) => d.data())
      .sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateAdStatus(adId, nextStatus) {
  const isAdm = await checkIsAdmin();
  if (!isAdm) throw new Error('Admin access required.');
  if (!['Active', 'Expired', 'Reported_Removed'].includes(nextStatus)) {
    throw new Error('Invalid status.');
  }

  const adRef = doc(db, 'advertisements', adId);
  const counterRef = doc(db, 'counters', 'platform');
  try {
    await runTransaction(db, async (tx) => {
      const [adSnap, counterSnap] = await Promise.all([tx.get(adRef), tx.get(counterRef)]);
      if (!adSnap.exists()) throw new Error('Advertisement not found.');
      const ad = adSnap.data();
      if (ad.Ad_Status === nextStatus) return;

      if (nextStatus === 'Active') {
        const endMs = timestampToMs(ad.End_Date);
        if (endMs > 0 && Date.now() > endMs) {
          throw new Error(
            'This advertisement has already passed its 30-day month-end date and cannot be restored as active.'
          );
        }
      }

      tx.update(adRef, {
        Ad_Status: nextStatus,
        reportedBy: nextStatus === 'Active' ? null : ad.reportedBy ?? null,
        reportReason: nextStatus === 'Active' ? null : ad.reportReason ?? null,
        updatedAt: serverTimestamp(),
      });

      if (counterSnap.exists()) {
        const currentCounters = counterSnap.data();
        const wasActive = ad.Ad_Status === 'Active';
        const willBeActive = nextStatus === 'Active';
        let delta = 0;
        if (wasActive && !willBeActive) delta = -1;
        if (!wasActive && willBeActive) delta = 1;
        if (delta !== 0) {
          tx.update(counterRef, {
            Active_Advertisements: Math.max(
              0,
              Number(currentCounters.Active_Advertisements || 0) + delta
            ),
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('30-day month-end')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `advertisements/${adId}`);
  }
}

export async function adminDeleteAdPermanently(adId) {
  const isAdm = await checkIsAdmin();
  if (!isAdm) throw new Error('Admin access required.');

  const adRef = doc(db, 'advertisements', adId);
  const counterRef = doc(db, 'counters', 'platform');
  try {
    await runTransaction(db, async (tx) => {
      const [adSnap, counterSnap] = await Promise.all([tx.get(adRef), tx.get(counterRef)]);
      if (!adSnap.exists()) return;
      const ad = adSnap.data();

      tx.delete(adRef);

      if (counterSnap.exists() && ad.Ad_Status === 'Active') {
        const currentCounters = counterSnap.data();
        tx.update(counterRef, {
          Active_Advertisements: Math.max(
            0,
            Number(currentCounters.Active_Advertisements || 0) - 1
          ),
          updatedAt: serverTimestamp(),
        });
      }
    });

    // Clean up any report records linked to the permanently deleted ad
    try {
      const repSnap = await getDocs(
        query(collection(db, 'reports'), where('adId', '==', adId), limit(50))
      );
      await Promise.all(repSnap.docs.map((d) => deleteDoc(d.ref)));
    } catch {
      // non-fatal cleanup
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `advertisements/${adId}`);
  }
}

export async function fetchAdminUsers() {
  const isAdm = await checkIsAdmin();
  if (!isAdm) throw new Error('Admin access required.');
  const path = 'profiles';
  try {
    const snap = await getDocs(query(collection(db, 'profiles'), limit(50)));
    return snap.docs
      .map((d) => d.data())
      .sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminModerateUser(uid, action) {
  const isAdm = await checkIsAdmin();
  if (!isAdm) throw new Error('Admin access required.');

  const profileRef = doc(db, 'profiles', uid);
  const privateRef = doc(db, 'users_private', uid);
  const counterRef = doc(db, 'counters', 'platform');

  try {
    await runTransaction(db, async (tx) => {
      const [profileSnap, privateSnap, counterSnap] = await Promise.all([
        tx.get(profileRef),
        tx.get(privateRef),
        tx.get(counterRef),
      ]);
      if (!profileSnap.exists()) throw new Error('User profile not found.');
      const p = profileSnap.data();

      if (action === 'hide') {
        tx.update(profileRef, {
          Search_Visible: false,
          updatedAt: serverTimestamp(),
        });
      } else if (action === 'restore') {
        tx.update(profileRef, {
          Account_Status: 'Active',
          Search_Visible: Number(p.Active_Commitments || 0) < Number(p.Max_Commitments || 1),
          updatedAt: serverTimestamp(),
        });
        if (privateSnap.exists()) {
          tx.update(privateRef, {
            Account_Status: 'Active',
            updatedAt: serverTimestamp(),
          });
          const blockedRef = doc(db, 'blocked_emails', privateSnap.data().emailHash);
          tx.delete(blockedRef);
        }
        if (counterSnap.exists() && p.Account_Status === 'Deleted') {
          tx.update(counterRef, {
            Active_Users: Number(counterSnap.data().Active_Users || 0) + 1,
            updatedAt: serverTimestamp(),
          });
        }
      } else if (action === 'suspend') {
        tx.update(profileRef, {
          Account_Status: 'Deleted',
          Search_Visible: false,
          Who_They_Are: 'Account suspended by administrator',
          Picture_Link: '',
          Video_Link: '',
          Video_Type: '',
          updatedAt: serverTimestamp(),
        });
        if (privateSnap.exists()) {
          const priv = privateSnap.data();
          tx.update(privateRef, {
            Account_Status: 'Deleted',
            updatedAt: serverTimestamp(),
          });
          tx.set(doc(db, 'blocked_emails', priv.emailHash), {
            uid,
            emailHash: priv.emailHash,
            blockedAt: serverTimestamp(),
          });
        }
        if (counterSnap.exists() && p.Account_Status === 'Active') {
          tx.update(counterRef, {
            Active_Users: Math.max(0, Number(counterSnap.data().Active_Users || 0) - 1),
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `profiles/${uid}`);
  }
}

