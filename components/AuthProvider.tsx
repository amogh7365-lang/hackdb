"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

interface AuthContextType {
  user: { name: string; role: "admin" | "volunteer" } | null;
  loading: boolean;
  role: "admin" | "volunteer" | null;
  login: (code: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Simple hardcoded codes for the event
const ADMIN_CODE = "ADMIN2026";
const VOLUNTEER_CODE = "HACK2026";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<{ name: string; role: "admin" | "volunteer" } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing session in localStorage
    const savedSession = localStorage.getItem("hack_session");
    if (savedSession) {
      try {
        const session = JSON.parse(savedSession);
        setUser(session);
      } catch (e) {
        localStorage.removeItem("hack_session");
      }
    }
    setLoading(false);
  }, []);

  const login = async (code: string): Promise<boolean> => {
    let sessionUser = null;
    
    if (code === ADMIN_CODE) {
      sessionUser = { name: "System Admin", role: "admin" as const };
    } else if (code === VOLUNTEER_CODE) {
      sessionUser = { name: "Volunteer Staff", role: "volunteer" as const };
    }

    if (sessionUser) {
      setUser(sessionUser);
      localStorage.setItem("hack_session", JSON.stringify(sessionUser));
      return true;
    }
    
    return false;
  };

  const logout = async () => {
    setUser(null);
    localStorage.removeItem("hack_session");
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      role: user?.role || null, 
      login, 
      logout 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
