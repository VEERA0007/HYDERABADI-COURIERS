import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType
} from "../firebase.js";
import { APP_ACCESS_CONFIG } from "../data/demoExamples.js";

const PERMISSION_STORE_KEY = "hc_permissions_accepted_v1";

function loadAcceptedPermissions() {
  try {
    const raw = localStorage.getItem(PERMISSION_STORE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveAcceptedPermissions(map) {
  try {
    localStorage.setItem(PERMISSION_STORE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

const AuthContext = createContext({
  user: null,
  authReady: false,
  authLoading: true,
  isAdmin: false,
  isStaff: false,
  isDemo: false,
  demoApp: null,
  staffRole: null,
  staffZone: null,
  signInWithGoogle: async () => {},
  signIn: async () => {},
  signOutUser: async () => {},
  signOut: async () => {},
  enterDemoMode: () => {},
  exitDemoMode: () => {},
  hasAcceptedPermissions: () => false,
  acceptPermissions: () => {},
  authError: null
});

function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdminFlag, setIsAdminFlag] = useState(false);
  const [isStaffFlag, setIsStaffFlag] = useState(false);
  const [realRole, setRealRole] = useState(null);
  const [realZone, setRealZone] = useState(null);
  const [authError, setAuthError] = useState(null);
  const [demoApp, setDemoApp] = useState(null);
  const [acceptedMap, setAcceptedMap] = useState(loadAcceptedPermissions);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setFirebaseUser(nextUser);
      setAuthError(null);
      if (!nextUser) {
        setIsAdminFlag(false);
        setIsStaffFlag(false);
        setRealRole(null);
        setRealZone(null);
        setAuthReady(true);
        return;
      }
      const emailVerified = Boolean(nextUser.emailVerified);
      const bootstrappedAdmin = emailVerified && nextUser.email === ADMIN_EMAIL;
      try {
        const userRef = doc(db, "users", nextUser.uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists() && emailVerified) {
          await setDoc(userRef, {
            uid: nextUser.uid,
            displayName: (nextUser.displayName || nextUser.email?.split("@")[0] || "Seller").slice(0, 100),
            role: "seller",
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        }
        let adminFlag = bootstrappedAdmin;
        if (!adminFlag && emailVerified) {
          try {
            const adminSnap = await getDoc(doc(db, "admins", nextUser.uid));
            adminFlag = adminSnap.exists();
          } catch {
            adminFlag = false;
          }
        }
        let staffFlag = adminFlag;
        let resolvedRole = adminFlag ? "admin" : null;
        let resolvedZone = adminFlag ? "HUB" : null;
        if (!adminFlag && emailVerified) {
          try {
            const staffSnap = await getDoc(doc(db, "staff", nextUser.uid));
            if (staffSnap.exists()) {
              const data = staffSnap.data();
              staffFlag = true;
              resolvedRole = data.role ?? "ops";
              resolvedZone = data.zoneId ?? "HUB";
            }
          } catch {
            staffFlag = false;
          }
        }
        setIsAdminFlag(adminFlag);
        setIsStaffFlag(staffFlag);
        setRealRole(resolvedRole);
        setRealZone(resolvedZone);
      } catch (err) {
        if (err instanceof Error && err.message.includes("Missing or insufficient permissions")) {
          handleFirestoreError(err, OperationType.GET, `users/${nextUser.uid}`);
        }
        setAuthError(err instanceof Error ? err.message : "Unable to load account profile.");
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  const demoUser = demoApp
    ? {
        uid: `demo-${demoApp}`,
        displayName: APP_ACCESS_CONFIG[demoApp]?.exampleAccount?.name || "Demo User",
        email: APP_ACCESS_CONFIG[demoApp]?.exampleAccount?.email || "demo@hyderabadicouriers.in",
        emailVerified: true,
        isDemo: true
      }
    : null;

  const activeUser = firebaseUser && !demoApp ? firebaseUser : demoUser;
  const isDemo = Boolean(demoApp && !firebaseUser) || Boolean(demoApp);
  const demoRole = demoApp ? APP_ACCESS_CONFIG[demoApp]?.exampleAccount?.role : null;
  const demoZone = demoApp ? APP_ACCESS_CONFIG[demoApp]?.exampleAccount?.zoneId : null;

  const isAdmin = isDemo ? demoRole === "admin" : isAdminFlag;
  const isStaff = isDemo ? ["admin", "hub", "rider", "ops"].includes(demoRole) : isStaffFlag;
  const staffRole = isDemo ? demoRole : realRole;
  const staffZone = isDemo ? demoZone : realZone;

  const permissionKey = (appId) => `${appId}:${activeUser?.uid || "guest"}`;

  function hasAcceptedPermissions(appId) {
    if (!activeUser) return false;
    return Boolean(acceptedMap[permissionKey(appId)]);
  }

  function acceptPermissions(appId, overrideUid) {
    const key = `${appId}:${overrideUid || activeUser?.uid || `demo-${appId}`}`;
    setAcceptedMap((prev) => {
      const next = { ...prev, [key]: new Date().toISOString() };
      saveAcceptedPermissions(next);
      return next;
    });
  }

  function enterDemoMode(appId) {
    if (!APP_ACCESS_CONFIG[appId]) return;
    setAuthError(null);
    setDemoApp(appId);
    acceptPermissions(appId, `demo-${appId}`);
  }

  function exitDemoMode() {
    setDemoApp(null);
  }

  async function signInWithGoogle() {
    setAuthError(null);
    setDemoApp(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Sign-in was cancelled or blocked.");
    }
  }

  async function signOutUser() {
    setDemoApp(null);
    if (firebaseUser) {
      await signOut(auth);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user: demoApp ? demoUser : firebaseUser,
        authReady,
        authLoading: !authReady,
        isAdmin,
        isStaff,
        isDemo,
        demoApp,
        staffRole,
        staffZone,
        signInWithGoogle,
        signIn: signInWithGoogle,
        signOutUser,
        signOut: signOutUser,
        enterDemoMode,
        exitDemoMode,
        hasAcceptedPermissions,
        acceptPermissions,
        authError
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

function useAuth() {
  return useContext(AuthContext);
}

export { AuthProvider, useAuth };
