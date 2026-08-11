import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ScoreBadge } from "@/components/design/ScoreBadge";
import { deriveScoreCategory } from "@/lib/scoreCategory";

describe("deriveScoreCategory", () => {
  it("derives Low for scores under 34 by default", () => {
    expect(deriveScoreCategory(10, "attention")).toBe("Low");
  });

  it("derives Moderate for scores in the middle band", () => {
    expect(deriveScoreCategory(50, "attention")).toBe("Moderate");
  });

  it("derives High for high scores when the polarity is attention", () => {
    expect(deriveScoreCategory(90, "attention")).toBe("High");
  });

  it("derives Positive for high scores when the polarity is opportunity", () => {
    expect(deriveScoreCategory(90, "opportunity")).toBe("Positive");
  });

  it("bounds out of range scores instead of throwing", () => {
    expect(deriveScoreCategory(150, "attention")).toBe("High");
    expect(deriveScoreCategory(-20, "attention")).toBe("Low");
  });
});

describe("ScoreBadge", () => {
  it("always renders both the numeric score and the category label", () => {
    render(<ScoreBadge score={82} />);
    expect(screen.getByText("82")).toBeInTheDocument();
    expect(screen.getByText("High")).toBeInTheDocument();
  });

  it("cannot be told to show a category that disagrees with the score", () => {
    render(<ScoreBadge score={12} polarity="opportunity" />);
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("Low")).toBeInTheDocument();
    expect(screen.queryByText("Positive")).not.toBeInTheDocument();
  });
});
