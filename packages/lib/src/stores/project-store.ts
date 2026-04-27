import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Project {
  id: string;
  name: string;
  country: string;
  categoryId: string;
  status: "DRAFT" | "PROCESSING" | "READY" | "COMPLETED";
  updatedAt: string;
}

interface ProjectState {
  /** 현재 선택된 프로젝트 */
  selectedProject: Project | null;
  /** 프로젝트 목록 캐시 */
  projects: Project[];
  /** 프로젝트 선택 */
  selectProject: (project: Project | null) => void;
  /** 프로젝트 목록 세팅 */
  setProjects: (projects: Project[]) => void;
  /** 프로젝트 상태 업데이트 */
  updateProjectStatus: (id: string, status: Project["status"]) => void;
  /** 프로젝트 추가 */
  addProject: (project: Project) => void;
  /** 프로젝트 삭제 */
  removeProject: (id: string) => void;
}

export const useProjectStore = create<ProjectState>()(
  persist(
    (set, get) => ({
      selectedProject: null,
      projects: [],

      selectProject: (project) => set({ selectedProject: project }),

      setProjects: (projects) => set({ projects }),

      updateProjectStatus: (id, status) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === id ? { ...p, status } : p
          ),
          selectedProject:
            state.selectedProject?.id === id
              ? { ...state.selectedProject, status }
              : state.selectedProject,
        })),

      addProject: (project) =>
        set((state) => ({
          projects: [project, ...state.projects],
        })),

      removeProject: (id) =>
        set((state) => ({
          projects: state.projects.filter((p) => p.id !== id),
          selectedProject:
            state.selectedProject?.id === id ? null : state.selectedProject,
        })),
    }),
    {
      name: "kexport-project-store",
      partialize: (state) => ({
        selectedProject: state.selectedProject,
      }),
    }
  )
);
