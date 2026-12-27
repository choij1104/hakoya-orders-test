// Family sharing: thin wrapper over Firebase Auth + Firestore.
// Bundled to vendor/family-sync.js (see README).
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, connectFirestoreEmulator,
  collection, doc, getDoc, onSnapshot, setDoc, updateDoc, deleteDoc, serverTimestamp,
  terminate, clearIndexedDbPersistence } from 'firebase/firestore';

let auth, fs, user = null, unsub = null;
const stamp = () => ({ updated_by: user.email, updated_at: serverTimestamp() });

window.FamilySync = {
  start(cfg, onUser) {
    const app = initializeApp(cfg);
    auth = getAuth(app);
    fs = initializeFirestore(app, {
      ignoreUndefinedProperties: true,
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
    });
    if (cfg.emulator) {
      connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(fs, '127.0.0.1', 8080);
    }
    onAuthStateChanged(auth, async u => {
      user = u;
      if (unsub) { unsub(); unsub = null; }
      if (!u) return onUser(null);
      try {
        const m = await getDoc(doc(fs, 'members', u.uid));
        onUser({ email: u.email, role: m.exists() ? m.data().role : null });
      } catch (e) { onUser({ email: u.email, role: null, error: e.message }); }
    });
  },
  signIn: (email, pw) => signInWithEmailAndPassword(auth, email, pw),
  // Also erases the cached customer data from this device.
  async signOut() {
    if (unsub) { unsub(); unsub = null; }
    await signOut(auth);
    await terminate(fs);
    await clearIndexedDbPersistence(fs);
  },
  subscribe(cb, onErr) {
    unsub = onSnapshot(collection(fs, 'orders'), { includeMetadataChanges: true }, s => {
      cb(s.docs.map(d => {
        const o = d.data({ serverTimestamps: 'estimate' });
        if (o.updated_at && o.updated_at.toDate) o.updated_at = o.updated_at.toDate().toISOString();
        return o;
      }), s.metadata.fromCache);
    }, onErr);
  },
  // These resolve only after the server confirms; offline writes are queued.
  put: o => setDoc(doc(fs, 'orders', o.id), { ...o, ...stamp() }),
  patch: (id, f) => updateDoc(doc(fs, 'orders', id), { ...f, ...stamp() }),
  del: id => deleteDoc(doc(fs, 'orders', id))
};
