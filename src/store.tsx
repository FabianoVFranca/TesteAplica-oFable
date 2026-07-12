import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  writeBatch,
  type WriteBatch,
} from 'firebase/firestore';
import type {
  AppData,
  Measurement,
  Profile,
  WorkoutSession,
  WorkoutTemplate,
} from './types';
import { db } from './firebase';
import { clearLegacyLocalData, emptyData, loadLegacyLocalData } from './storage';

interface Store {
  data: AppData;
  loading: boolean;
  setProfile: (profile: Profile) => void;
  saveTemplate: (template: WorkoutTemplate) => void;
  deleteTemplate: (id: string) => void;
  addSession: (session: WorkoutSession) => void;
  deleteSession: (id: string) => void;
  addMeasurement: (measurement: Measurement) => void;
  deleteMeasurement: (id: string) => void;
  replaceAll: (data: AppData) => Promise<void>;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({
  uid,
  children,
}: {
  uid: string;
  children: ReactNode;
}) {
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [loaded, setLoaded] = useState({
    user: false,
    templates: false,
    sessions: false,
    measurements: false,
  });
  const legacyChecked = useRef(false);

  const userDoc = useMemo(() => doc(db, 'users', uid), [uid]);
  const templatesCol = useMemo(
    () => collection(db, 'users', uid, 'templates'),
    [uid],
  );
  const sessionsCol = useMemo(
    () => collection(db, 'users', uid, 'sessions'),
    [uid],
  );
  const measurementsCol = useMemo(
    () => collection(db, 'users', uid, 'measurements'),
    [uid],
  );

  useEffect(() => {
    const unsubs = [
      onSnapshot(userDoc, (snap) => {
        const d = snap.data() as { profile?: Profile } | undefined;
        setProfileState(d?.profile ?? null);
        setLoaded((l) => ({ ...l, user: true }));
      }),
      onSnapshot(templatesCol, (snap) => {
        setTemplates(snap.docs.map((doc) => doc.data() as WorkoutTemplate));
        setLoaded((l) => ({ ...l, templates: true }));
      }),
      onSnapshot(sessionsCol, (snap) => {
        const list = snap.docs.map((doc) => doc.data() as WorkoutSession);
        list.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
        setSessions(list);
        setLoaded((l) => ({ ...l, sessions: true }));
      }),
      onSnapshot(measurementsCol, (snap) => {
        const list = snap.docs.map((doc) => doc.data() as Measurement);
        list.sort((a, b) => a.date.localeCompare(b.date));
        setMeasurements(list);
        setLoaded((l) => ({ ...l, measurements: true }));
      }),
    ];
    return () => unsubs.forEach((u) => u());
  }, [userDoc, templatesCol, sessionsCol, measurementsCol]);

  const loading = !Object.values(loaded).every(Boolean);

  const data = useMemo<AppData>(
    () => ({
      schemaVersion: 2,
      profile,
      templates,
      sessions,
      measurements,
    }),
    [profile, templates, sessions, measurements],
  );

  const replaceAll = useCallback(
    async (next: AppData) => {
      // O writeBatch do Firestore aceita no máximo 500 operações;
      // dividimos em lotes de 450 para suportar backups grandes.
      const ops: Array<(b: WriteBatch) => void> = [];
      ops.push((b) =>
        b.set(userDoc, { schemaVersion: 2, profile: next.profile ?? null }),
      );
      // Remove docs atuais que não estão no novo conjunto.
      const nextTemplateIds = new Set(next.templates.map((t) => t.id));
      const nextSessionIds = new Set(next.sessions.map((s) => s.id));
      const nextMeasurementIds = new Set(next.measurements.map((m) => m.id));
      templates.forEach((t) => {
        if (!nextTemplateIds.has(t.id))
          ops.push((b) => b.delete(doc(templatesCol, t.id)));
      });
      sessions.forEach((s) => {
        if (!nextSessionIds.has(s.id))
          ops.push((b) => b.delete(doc(sessionsCol, s.id)));
      });
      measurements.forEach((m) => {
        if (!nextMeasurementIds.has(m.id))
          ops.push((b) => b.delete(doc(measurementsCol, m.id)));
      });
      next.templates.forEach((t) =>
        ops.push((b) => b.set(doc(templatesCol, t.id), t)),
      );
      next.sessions.forEach((s) =>
        ops.push((b) => b.set(doc(sessionsCol, s.id), s)),
      );
      next.measurements.forEach((m) =>
        ops.push((b) => b.set(doc(measurementsCol, m.id), m)),
      );

      const CHUNK = 450;
      for (let i = 0; i < ops.length; i += CHUNK) {
        const batch = writeBatch(db);
        ops.slice(i, i + CHUNK).forEach((op) => op(batch));
        await batch.commit();
      }
    },
    [userDoc, templatesCol, sessionsCol, measurementsCol, templates, sessions, measurements],
  );

  // Oferece importar dados antigos do localStorage na primeira entrada.
  useEffect(() => {
    if (loading || legacyChecked.current) return;
    legacyChecked.current = true;
    const legacy = loadLegacyLocalData();
    const isEmpty =
      !profile &&
      templates.length === 0 &&
      sessions.length === 0 &&
      measurements.length === 0;
    if (
      legacy &&
      isEmpty &&
      (legacy.templates.length > 0 ||
        legacy.sessions.length > 0 ||
        legacy.measurements.length > 0 ||
        legacy.profile)
    ) {
      if (
        window.confirm(
          'Encontramos dados salvos neste navegador. Deseja importá-los para a sua conta?',
        )
      ) {
        replaceAll(legacy).then(() => clearLegacyLocalData());
      } else {
        clearLegacyLocalData();
      }
    }
  }, [loading, profile, templates, sessions, measurements, replaceAll]);

  const setProfile = useCallback(
    (p: Profile) => {
      setDoc(userDoc, { schemaVersion: 2, profile: p }, { merge: true });
    },
    [userDoc],
  );

  const saveTemplate = useCallback(
    (template: WorkoutTemplate) => {
      setDoc(doc(templatesCol, template.id), template);
    },
    [templatesCol],
  );

  const deleteTemplate = useCallback(
    (id: string) => {
      deleteDoc(doc(templatesCol, id));
    },
    [templatesCol],
  );

  const addSession = useCallback(
    (session: WorkoutSession) => {
      setDoc(doc(sessionsCol, session.id), session);
    },
    [sessionsCol],
  );

  const deleteSession = useCallback(
    (id: string) => {
      deleteDoc(doc(sessionsCol, id));
    },
    [sessionsCol],
  );

  const addMeasurement = useCallback(
    (measurement: Measurement) => {
      setDoc(doc(measurementsCol, measurement.id), measurement);
    },
    [measurementsCol],
  );

  const deleteMeasurement = useCallback(
    (id: string) => {
      deleteDoc(doc(measurementsCol, id));
    },
    [measurementsCol],
  );

  const value = useMemo<Store>(
    () => ({
      data,
      loading,
      setProfile,
      saveTemplate,
      deleteTemplate,
      addSession,
      deleteSession,
      addMeasurement,
      deleteMeasurement,
      replaceAll,
    }),
    [
      data,
      loading,
      setProfile,
      saveTemplate,
      deleteTemplate,
      addSession,
      deleteSession,
      addMeasurement,
      deleteMeasurement,
      replaceAll,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore deve ser usado dentro de StoreProvider');
  return ctx;
}

export { emptyData };
