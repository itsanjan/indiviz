import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import KpiWidget from "./KpiWidget";

describe("KpiWidget", () => {
  it("renders the title and a placeholder before any live value arrives", () => {
    render(<KpiWidget tagId="00000000-0000-0000-0000-000000000000" title="Feed Line Pressure" unit="bar" />);
    expect(screen.getByText("Feed Line Pressure")).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});
