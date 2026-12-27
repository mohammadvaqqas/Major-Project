import { useEffect } from "react";
import { useSessionContext } from "@/context/SessionContext";

const useAcademicSessions = (onActiveYearResolved) => {
  const { sessions, activeYear, isLoaded, reloadSessions } = useSessionContext();

  useEffect(() => {
    if (isLoaded && activeYear) {
      onActiveYearResolved?.(activeYear);
    }
  }, [isLoaded, activeYear]);

  return {
    sessions,
    activeYear,
    reloadSessions,
  };
};

export default useAcademicSessions;
