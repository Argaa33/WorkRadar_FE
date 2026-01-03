"use client";
import React, { createContext, useContext, useState, ReactNode } from "react";

export type Tugas = {
  id: number;
  judul: string;
  status: "Belum selesai" | "Selesai" | "Sedang dikerjakan" | "Terlambat";
  // deadline menyimpan tanggal (YYYY-MM-DD) ketika tugas harus diselesaikan
  deadline?: string;
  // optional waktu mulai/selesai (format 'HH:MM') untuk tugas yang memiliki slot waktu
  startTime?: string;
  endTime?: string;
  pending?: boolean; // optimistic flag while waiting server
  // alternatif untuk waktu — lama pekerjaan dalam jam (bisa desimal)
  durationHours?: number;
  // (no duplicate fields)
  // apakah tugas berulang (simple flag, implementasi lanjutan tidak termasuk sekarang)
  recurring?: boolean;
  completedAt?: string; // ISO timestamp ketika tugas ditandai selesai
  prioritas?: "Tinggi" | "Sedang" | "Rendah";
};

const defaultTugas: Tugas[] = [
];

const TugasContext = createContext<{
  tugasList: Tugas[];
  setTugasList: React.Dispatch<React.SetStateAction<Tugas[]>>;
  // returns the task and whether it was newly created (optimistic)
  addTugas: (t: Omit<Tugas, 'id' | 'completedAt'>) => { task: Tugas; created: boolean };
  updateTugas: (id: number, patch: Partial<Tugas>) => void;
  deleteTugas: (id: number) => void;
} | undefined>(undefined);

export function useTugas() {
  const context = useContext(TugasContext);
  if (!context) throw new Error("useTugas harus di dalam TugasProvider");
  return context;
}

export function TugasProvider({ children }: { children: ReactNode }) {
  // Initialize with server-friendly default to avoid hydration mismatch.
  const [tugasList, setTugasList] = useState<Tugas[]>(defaultTugas);

  // on mount, load persisted tasks from localStorage (client-only)
  React.useEffect(() => {
    try {
      const data = localStorage.getItem('tugasList');
      if (data) setTugasList(JSON.parse(data));
    } catch (e) {
      // ignore
    }
  }, []);

  // persist when tugasList changes
  React.useEffect(() => {
    try {
      localStorage.setItem('tugasList', JSON.stringify(tugasList));
    } catch (e) {
      // ignore
    }
  }, [tugasList]);

  function addTugas(t: Omit<Tugas, 'id' | 'completedAt'>) {
    // dedupe: consider same if title (case-insensitive, trimmed), deadline, start & end time match
    const normalize = (s?: string) => (s || '').trim().toLowerCase();
    let created = false;
    let resultTask: Tugas | undefined;

    setTugasList((prev) => {
      const exists = prev.find((it) =>
        normalize(it.judul) === normalize(t.judul) &&
        (it.deadline || '') === (t.deadline || '') &&
        ((it.startTime || (it as any).start_time || '') === (t.startTime || (t as any).start_time || '')) &&
        ((it.endTime || (it as any).end_time || '') === (t.endTime || (t as any).end_time || ''))
      );

      if (exists) {
        resultTask = exists;
        return prev; // no change
      }

      // create new
      const next: Tugas = { ...t, id: Date.now(), completedAt: undefined } as Tugas;
      created = true;
      resultTask = next;
      const arr = [...prev, next];
      arr.sort((a, b) => {
        const da = a.deadline || '';
        const db = b.deadline || '';
        if (da < db) return -1;
        if (da > db) return 1;

        const sa = (a.startTime || (a as any).start_time || '') as string;
        const sb = (b.startTime || (b as any).start_time || '') as string;
        if (!sa && !sb) return 0;
        if (!sa) return 1;
        if (!sb) return -1;
        return sa.localeCompare(sb);
      });
      return arr;
    });

    // at this point resultTask and created have been set by the updater
    return { task: resultTask as Tugas, created };
  }

  function updateTugas(id: number, patch: Partial<Tugas>) {
    setTugasList((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }

  function deleteTugas(id: number) {
    setTugasList((prev) => prev.filter((t) => t.id !== id));
  }

  return (
    <TugasContext.Provider value={{ tugasList, setTugasList, addTugas, updateTugas, deleteTugas }}>
      {children}
    </TugasContext.Provider>
  );
}
