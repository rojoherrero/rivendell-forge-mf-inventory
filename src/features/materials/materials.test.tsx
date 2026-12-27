import { afterEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { ReservationsTable } from "./ReservationsTable";
import { renderRemote, SAMPLE_RESERVATION } from "../../test/testUtils";

describe("ReservationsTable", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders loading, empty, and populated states", () => {
    const { rerender } = renderRemote(
      <ReservationsTable isLoading={true} reservations={[]} />,
    );
    expect(document.querySelector(".animate-pulse")).toBeInTheDocument();

    rerender(<ReservationsTable isLoading={false} reservations={[]} />);
    expect(
      screen.getByText(/No stock reservations recorded yet/i),
    ).toBeInTheDocument();

    rerender(
      <ReservationsTable
        isLoading={false}
        reservations={[SAMPLE_RESERVATION]}
      />,
    );
    expect(screen.getByText("comm-anduril-01")).toBeInTheDocument();
    expect(screen.getByText("1 item(s)")).toBeInTheDocument();
    expect(screen.getByText("Reforging shards of Narsil")).toBeInTheDocument();
  });
});
