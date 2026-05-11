import axios, { type AxiosInstance } from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 30_000,
      headers: { "Content-Type": "application/json" },
    });

    // Request interceptor: JWT 토큰 자동 첨부
    this.client.interceptors.request.use((config) => {
      if (typeof window !== "undefined") {
        const token = localStorage.getItem("kexport:accessToken");
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
      return config;
    });

    // Response interceptor: 401 → 토큰 갱신 시도
    this.client.interceptors.response.use(
      (res) => res,
      async (error) => {
        if (error.response?.status === 401) {
          const refreshToken = localStorage.getItem("kexport:refreshToken");
          if (refreshToken) {
            try {
              const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, {
                refreshToken,
              });
              localStorage.setItem("kexport:accessToken", data.data.accessToken);
              localStorage.setItem("kexport:refreshToken", data.data.refreshToken);
              error.config.headers.Authorization = `Bearer ${data.data.accessToken}`;
              return this.client(error.config);
            } catch {
              localStorage.removeItem("kexport:accessToken");
              localStorage.removeItem("kexport:refreshToken");
              window.location.href = "/login";
            }
          }
        }
        return Promise.reject(error);
      }
    );
  }

  // ─── Auth ───────────────────────────────────────────────

  login(email: string, password: string) {
    return this.client.post("/auth/login", { email, password });
  }

  register(data: { email: string; password: string; name?: string; company?: string }) {
    return this.client.post("/auth/register", data);
  }

  // ─── Projects ───────────────────────────────────────────

  getProjects() {
    return this.client.get("/projects");
  }

  getProject(id: string) {
    return this.client.get(`/projects/${id}`);
  }

  createProject(data: { name: string; categoryId: string; country: string }) {
    return this.client.post("/projects", data);
  }

  updateProject(id: string, data: Record<string, unknown>) {
    return this.client.patch(`/projects/${id}`, data);
  }

  deleteProject(id: string) {
    return this.client.delete(`/projects/${id}`);
  }

  // ─── Files ──────────────────────────────────────────────

  uploadFile(projectId: string, file: File) {
    const form = new FormData();
    form.append("file", file);
    return this.client.post(`/projects/${projectId}/files`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  }

  getFiles(projectId: string) {
    return this.client.get(`/projects/${projectId}/files`);
  }

  // ─── Generate ───────────────────────────────────────────

  generateContent(projectId: string) {
    return this.client.post(`/projects/${projectId}/generate`);
  }

  getJobStatus(projectId: string, jobId: string) {
    return this.client.get(`/projects/${projectId}/generate/jobs/${jobId}`);
  }

  getContents(projectId: string) {
    return this.client.get(`/projects/${projectId}/generate/contents`);
  }

  // ─── SNS ────────────────────────────────────────────────

  generateSns(projectId: string, platforms: string[]) {
    return this.client.post(`/projects/${projectId}/sns/generate`, { platforms });
  }

  getSnsPackages(projectId: string) {
    return this.client.get(`/projects/${projectId}/sns`);
  }

  // ─── Export ─────────────────────────────────────────────

  exportHtml(projectId: string, contentId: string) {
    return this.client.get(`/projects/${projectId}/export/html/${contentId}`);
  }

  exportPdf(projectId: string, contentId: string) {
    return this.client.get(`/projects/${projectId}/export/pdf/${contentId}`);
  }
}

export const apiClient = new ApiClient();
