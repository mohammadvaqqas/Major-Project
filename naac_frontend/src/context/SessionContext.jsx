import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import SessionService from "@/service/sessionService";

const FALLBACK_SESSIONS = [
  { id: 1, year: "2024-25", isActive: true },
  { id: 2, year: "2023-24", isActive: false },
  { id: 3, year: "2022-23", isActive: false },
];

const SessionContext = createContext({
  sessions: FALLBACK_SESSIONS,
  activeYear: "2024-25",
  isLoaded: false,
  reloadSessions: async () => {},
});

export const SessionProvider = ({ children }) => {
  const [sessions, setSessions] = useState(FALLBACK_SESSIONS);
  const [activeYear, setActiveYear] = useState("2024-25");
  const [isLoaded, setIsLoaded] = useState(false);

  const reloadSessions = useCallback(async () => {
    try {
      const res = await SessionService.getSessions();
      if (res?.data?.success && res?.data?.data) {
        const list = res.data.data.sessions || [];
        const active =
          res.data.data.activeSession?.year || list[0]?.year || "2024-25";
        if (list.length > 0) {
          setSessions(list);
          setActiveYear(active);
        }
      }
    } catch {
      // Keep fallback sessions if offline
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    reloadSessions();
  }, [reloadSessions]);

  return (
    <SessionContext.Provider
      value={{ sessions, activeYear, isLoaded, reloadSessions }}
    >
      {!isLoaded ? (
        <div className="flex-1 flex items-center justify-center bg-slate-50 text-xs font-medium text-slate-500">
          Loading active academic session...
        </div>
      ) : (
        children
      )}
    </SessionContext.Provider>
  );
};

export const useSessionContext = () => useContext(SessionContext);
