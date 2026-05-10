"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { ActorRole } from "@/lib/types";

interface RoleContextValue {
  currentRole: ActorRole;
  setCurrentRole: (role: ActorRole) => void;
  projectRoles: Record<string, ActorRole>;
  setProjectRole: (projectId: string, role: ActorRole) => void;
  getRoleForProject: (projectId: string) => ActorRole;
}

const RoleContext = createContext<RoleContextValue>({
  currentRole: "pm",
  setCurrentRole: () => {},
  projectRoles: {},
  setProjectRole: () => {},
  getRoleForProject: () => "pm",
});

export function RoleProvider({ children }: { children: ReactNode }) {
  const [currentRole, setCurrentRoleState] = useState<ActorRole>("pm");
  const [projectRoles, setProjectRolesState] = useState<Record<string, ActorRole>>({});

  useEffect(() => {
    const savedRole = localStorage.getItem("speckit_role") as ActorRole | null;
    if (savedRole) setCurrentRoleState(savedRole);

    const savedProjectRoles = localStorage.getItem("speckit_project_roles");
    if (savedProjectRoles) {
      try { setProjectRolesState(JSON.parse(savedProjectRoles)); } catch {}
    }
  }, []);

  function setCurrentRole(role: ActorRole) {
    setCurrentRoleState(role);
    localStorage.setItem("speckit_role", role);
  }

  function setProjectRole(projectId: string, role: ActorRole) {
    setProjectRolesState((prev) => {
      const next = { ...prev, [projectId]: role };
      localStorage.setItem("speckit_project_roles", JSON.stringify(next));
      return next;
    });
  }

  const getRoleForProject = useCallback(
    (projectId: string): ActorRole => projectRoles[projectId] ?? currentRole,
    [projectRoles, currentRole]
  );

  return (
    <RoleContext.Provider value={{ currentRole, setCurrentRole, projectRoles, setProjectRole, getRoleForProject }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  return useContext(RoleContext);
}
