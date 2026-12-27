// Daybook — Optional Firebase Auth, Firestore Realtime Sync & Analytics
// Works cleanly offline: if opened via file:// or without internet, local mode continues unaffected.

const FIREBASE_SDK_VERSION = "11.10.0";
const SDK_BASE = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;

// Public client-side Firebase Web Config (protected by Firestore Security Rules in firestore.rules)
const firebaseConfig = {
  apiKey: "AIzaSyCP7SPPvMnq7qTHPLui2S2V5Po8MC4Etec",
  authDomain: "finance-fe367.firebaseapp.com",
  projectId: "finance-fe367",
  storageBucket: "finance-fe367.firebasestorage.app",
  messagingSenderId: "241220555018",
  appId: "1:241220555018:web:8430a7edb2ec68a2b72af3",
  measurementId: "G-KZ3WY52BBN",
};

let authMod = null;
let fsMod = null;
let appInstance = null;
let authInstance = null;
let dbInstance = null;
let currentUser = null;
let unsubscribeDoc = null;
let pushTimer = null;
let pendingPayload = null;
let initialized = false;
let initFailed = false;
let lastPushedAt = 0;

function bridge() {
  return window.DaybookBridge || null;
}

function setStatus(stateKey, message, isError = false) {
  const b = bridge();
  if (b && typeof b.notifyCloudStatus === "function") {
    b.notifyCloudStatus(stateKey, message, isError);
  }
}

function friendlyError(err) {
  const code = (err && err.code) || "";
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) {
    return "Wrong email or password. Try again or tap Create account.";
  }
  if (code.includes("email-already-in-use")) {
    return "An account with that email already exists. Try Sign in.";
  }
  if (code.includes("weak-password")) {
    return "Use a password with at least 6 characters.";
  }
  if (code.includes("invalid-email")) {
    return "Please enter a valid email address.";
  }
  if (code.includes("operation-not-allowed")) {
    return "Turn on Email/Password sign-in in Firebase Console → Authentication.";
  }
  if (code.includes("permission-denied")) {
    return "Update Firestore Security Rules from firestore.rules in Firebase Console.";
  }
  if (code.includes("network-request-failed") || code.includes("unavailable")) {
    return "No internet right now. Changes stay saved on this device.";
  }
  return (err && err.message) || "Cloud sync encountered an error.";
}

function userDocRef(uid) {
  return fsMod.doc(dbInstance, "users", uid, "daybook", "state");
}

function isOnlySampleState(stateObj) {
  if (!stateObj || typeof stateObj !== "object") return true;
  const entries = Array.isArray(stateObj.entries) ? stateObj.entries : [];
  const goals = Array.isArray(stateObj.goals) ? stateObj.goals : [];
  const templates = Array.isArray(stateObj.templates) ? stateObj.templates : [];
  const recurring = Array.isArray(stateObj.recurring) ? stateObj.recurring : [];
  const debts = Array.isArray(stateObj.debts) ? stateObj.debts : [];
  const limits = stateObj.categoryLimits && typeof stateObj.categoryLimits === "object" ? Object.keys(stateObj.categoryLimits) : [];
  const hasRealEntry = entries.some((e) => !e.isSample);
  const hasRealGoal = goals.some((g) => !g.isSample);
  const hasRealTpl = templates.some((t) => !t.isSample);
  return !hasRealEntry && !hasRealGoal && !hasRealTpl && recurring.length === 0 && debts.length === 0 && limits.length === 0;
}

async function initFirebase() {
  if (initialized) return true;
  if (initFailed) return false;

  const proto = window.location && window.location.protocol;
  if (proto !== "http:" && proto !== "https:") {
    setStatus("local", "Cloud sync activates when opened via HTTPS (or localhost).");
    return false;
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    setStatus("offline", "Offline — changes save locally and sync when back online.");
    return false;
  }

  try {
    setStatus("connecting", "Connecting to Firebase…");
    const [appMod, aMod, fMod, analyticsMod] = await Promise.all([
      import(`${SDK_BASE}/firebase-app.js`),
      import(`${SDK_BASE}/firebase-auth.js`),
      import(`${SDK_BASE}/firebase-firestore.js`),
      import(`${SDK_BASE}/firebase-analytics.js`).catch(() => null),
    ]);

    authMod = aMod;
    fsMod = fMod;
    appInstance = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(firebaseConfig);
    authInstance = authMod.getAuth(appInstance);
    dbInstance = fsMod.getFirestore(appInstance);

    if (analyticsMod && typeof analyticsMod.isSupported === "function") {
      analyticsMod
        .isSupported()
        .then((ok) => {
          if (ok) analyticsMod.getAnalytics(appInstance);
        })
        .catch(() => {});
    }

    authMod.onAuthStateChanged(authInstance, (user) => {
      handleAuthChanged(user);
    });

    initialized = true;
    return true;
  } catch (err) {
    initFailed = true;
    setStatus("offline", "Could not reach Firebase right now. Offline mode is active.");
    return false;
  }
}

async function handleAuthChanged(user) {
  if (unsubscribeDoc) {
    unsubscribeDoc();
    unsubscribeDoc = null;
  }
  currentUser = user || null;
  const b = bridge();
  if (b && typeof b.setCloudUser === "function") {
    b.setCloudUser(user ? { uid: user.uid, email: user.email || "" } : null);
  }

  if (!user) {
    setStatus("signedout", "Optional: sign in to sync across your phone and laptop.");
    return;
  }

  setStatus("syncing", "Checking cloud data…");
  await initialSyncAndListen(user);
}

async function initialSyncAndListen(user) {
  const b = bridge();
  if (!b) return;
  const ref = userDocRef(user.uid);

  try {
    const snap = await fsMod.getDoc(ref);
    const local = b.getStateSnapshot();

    if (!snap.exists()) {
      await pushToCloudNow(local.state, local.updatedAt || Date.now());
    } else {
      const data = snap.data() || {};
      const remoteState = data.state;
      const remoteUpdatedAt = Number(data.updatedAt) || 0;

      if (remoteState && typeof remoteState === "object") {
        if (isOnlySampleState(local.state) && !isOnlySampleState(remoteState)) {
          b.applyRemoteState(remoteState, remoteUpdatedAt);
          setStatus("synced", "Loaded your entries from cloud.");
        } else if (remoteUpdatedAt > (local.updatedAt || 0)) {
          b.applyRemoteState(remoteState, remoteUpdatedAt);
          setStatus("synced", "Synced latest changes from cloud.");
        } else if ((local.updatedAt || 0) > remoteUpdatedAt) {
          await pushToCloudNow(local.state, local.updatedAt);
        } else {
          setStatus("synced", "Up to date across your devices.");
        }
      }
    }
  } catch (err) {
    setStatus("error", friendlyError(err), true);
  }

  // Subscribe to realtime changes from other devices
  unsubscribeDoc = fsMod.onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() || {};
      const remoteUpdatedAt = Number(data.updatedAt) || 0;
      const remoteState = data.state;
      if (!remoteState || typeof remoteState !== "object") return;
      if (remoteUpdatedAt === lastPushedAt) return;

      const local = b.getStateSnapshot();
      if (remoteUpdatedAt > (local.updatedAt || 0)) {
        b.applyRemoteState(remoteState, remoteUpdatedAt);
        setStatus("synced", "Synced live from another device.");
      }
    },
    (err) => {
      setStatus("error", friendlyError(err), true);
    }
  );
}

async function pushToCloudNow(stateObj, updatedAt) {
  if (!currentUser || !dbInstance || !fsMod) return false;
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    pendingPayload = { state: stateObj, updatedAt };
    setStatus("offline", "Offline — will sync automatically when back online.");
    return false;
  }

  try {
    setStatus("syncing", "Saving to cloud…");
    const ts = Number(updatedAt) || Date.now();
    lastPushedAt = ts;
    await fsMod.setDoc(userDocRef(currentUser.uid), {
      schemaVersion: 2,
      updatedAt: ts,
      state: JSON.parse(JSON.stringify(stateObj)),
    });
    pendingPayload = null;
    setStatus("synced", `Synced · ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`);
    return true;
  } catch (err) {
    pendingPayload = { state: stateObj, updatedAt };
    setStatus("error", friendlyError(err), true);
    return false;
  }
}

function schedulePush(stateObj, updatedAt) {
  if (!currentUser || !initialized) return;
  pendingPayload = { state: stateObj, updatedAt };
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    if (pendingPayload) {
      pushToCloudNow(pendingPayload.state, pendingPayload.updatedAt);
    }
  }, 700);
}

async function ensureReady() {
  initFailed = false;
  const ok = await initFirebase();
  if (!ok) {
    throw new Error("Could not connect to Firebase. Check your internet connection and open over HTTPS.");
  }
}

window.DaybookCloud = {
  init: initFirebase,
  schedulePush,
  async signIn(email, password) {
    try {
      await ensureReady();
      await authMod.signInWithEmailAndPassword(authInstance, email, password);
      return { ok: true };
    } catch (err) {
      const msg = friendlyError(err);
      setStatus("error", msg, true);
      return { ok: false, error: msg };
    }
  },
  async signUp(email, password) {
    try {
      await ensureReady();
      await authMod.createUserWithEmailAndPassword(authInstance, email, password);
      return { ok: true };
    } catch (err) {
      const msg = friendlyError(err);
      setStatus("error", msg, true);
      return { ok: false, error: msg };
    }
  },
  async resetPassword(email) {
    try {
      await ensureReady();
      await authMod.sendPasswordResetEmail(authInstance, email);
      return { ok: true, message: "Password reset email sent. Check your inbox." };
    } catch (err) {
      return { ok: false, error: friendlyError(err) };
    }
  },
  async signOut() {
    try {
      if (authInstance && authMod) {
        await authMod.signOut(authInstance);
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: friendlyError(err) };
    }
  },
  async syncNow() {
    if (!currentUser) return;
    const b = bridge();
    if (!b) return;
    const local = b.getStateSnapshot();
    await pushToCloudNow(local.state, local.updatedAt || Date.now());
  },
  async pullCloud() {
    if (!currentUser || !dbInstance || !fsMod) return;
    const b = bridge();
    if (!b) return;
    try {
      setStatus("syncing", "Loading from cloud…");
      const snap = await fsMod.getDoc(userDocRef(currentUser.uid));
      if (!snap.exists()) {
        setStatus("synced", "No cloud backup yet. Tap Upload this device to create one.");
        return;
      }
      const data = snap.data() || {};
      if (data.state && typeof data.state === "object") {
        b.applyRemoteState(data.state, Number(data.updatedAt) || Date.now());
        setStatus("synced", "Loaded data from cloud.");
      }
    } catch (err) {
      setStatus("error", friendlyError(err), true);
    }
  },
};

window.addEventListener("online", () => {
  if (!initialized) {
    initFirebase();
  } else if (currentUser && pendingPayload) {
    pushToCloudNow(pendingPayload.state, pendingPayload.updatedAt);
  }
});

// Start quietly after initial page paint so offline rendering stays instantaneous
initFirebase();
