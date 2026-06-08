import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "../auth/AuthContext";
import { TrainingPage } from "./TrainingPage";

function renderAt(path: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/training" element={<TrainingPage />} />
          <Route path="/training/:moduleKey" element={<TrainingPage />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe("TrainingPage — Master Mentor Playbook", () => {
  beforeEach(() => {
    // AuthProvider calls fetch("/api/auth/me") on mount; make it fail cleanly.
    globalThis.fetch = vi.fn(() =>
      Promise.reject(new Error("no network in test"))
    ) as unknown as typeof fetch;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows the new tile in the mentor section", () => {
    renderAt("/training");
    expect(
      screen.getByRole("heading", { name: /Master Mentor Playbook/i })
    ).toBeInTheDocument();
  });

  it("keeps the existing external-course mentor tile", () => {
    renderAt("/training");
    expect(
      screen.getByRole("heading", { name: /Be a master mentor/i })
    ).toBeInTheDocument();
  });

  it("renders the built-in course on its module page", () => {
    renderAt("/training/master_mentor_playbook");
    expect(
      screen.getByRole("heading", { name: /Roles & Responsibilities/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /High-Quality Feedback/i })
    ).toBeInTheDocument();
  });
});
