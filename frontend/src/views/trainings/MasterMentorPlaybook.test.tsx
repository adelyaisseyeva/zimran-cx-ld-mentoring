import { render, screen } from "@testing-library/react";
import { MasterMentorPlaybook } from "./MasterMentorPlaybook";

describe("MasterMentorPlaybook", () => {
  it("renders all five module headings", () => {
    render(<MasterMentorPlaybook />);
    expect(
      screen.getByRole("heading", { name: /Roles & Responsibilities/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /The Morning Training/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Newbie Management/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Criteria & Grading/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /High-Quality Feedback/i })
    ).toBeInTheDocument();
  });

  it("renders the critical status-discipline warning", () => {
    render(<MasterMentorPlaybook />);
    expect(screen.getByText(/СТАТУС не меняем/i)).toBeInTheDocument();
  });

  it("renders the 3-revision rule", () => {
    render(<MasterMentorPlaybook />);
    expect(screen.getByText(/3-Revision Rule/i)).toBeInTheDocument();
  });
});
