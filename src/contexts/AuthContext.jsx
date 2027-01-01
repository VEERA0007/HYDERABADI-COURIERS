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
const AuthContext = createContext({
  user: null,
  authReady: false,
  isAdmin: false,
  isStaff: false,
  staffRole: null,
  staffZone: null,
  signInWithGoogle: async () => {
  },
  signOutUser: async () => {
  },
  authError: null
});
function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isStaff, setIsStaff] = useState(false);
  const [staffRole, setStaffRole] = useState(null);
  const [staffZone, setStaffZone] = useState(null);
  const [authError, setAuthError] = useState(null);
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (!nextUser) {
        setIsAdmin(false);
        setIsStaff(false);
        setStaffRole(null);
        setStaffZone(null);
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
        setIsAdmin(adminFlag);
        setIsStaff(staffFlag);
        setStaffRole(resolvedRole);
        setStaffZone(resolvedZone);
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
  async function signInWithGoogle() {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Sign-in was cancelled or blocked.");
    }
  }
  async function signOutUser() {
    await signOut(auth);
  }
  return <AuthContext.Provider
    value={{
      user,
      authReady,
      isAdmin,
      isStaff,
      staffRole,
      staffZone,
      signInWithGoogle,
      signOutUser,
      authError
    }}
  >
      {children}
    </AuthContext.Provider>;
}
function useAuth() {
  return useContext(AuthContext);
}
export {
  AuthProvider,
  useAuth
};
