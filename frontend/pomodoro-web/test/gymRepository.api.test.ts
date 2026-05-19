import { beforeEach, describe, expect, it, vi } from "vitest";

const axiosMocks = vi.hoisted(() => ({
  isAxiosError: vi.fn(),
}));

const httpMocks = vi.hoisted(() => ({
  post: vi.fn(),
  put: vi.fn(),
}));

const fallbackMocks = vi.hoisted(() => ({
  duplicateProgram: vi.fn(),
  saveProgram: vi.fn(),
}));

vi.mock("axios", () => ({
  default: axiosMocks,
  isAxiosError: axiosMocks.isAxiosError,
}));

vi.mock("@/api/httpClient", () => ({
  http: {
    post: httpMocks.post,
    put: httpMocks.put,
  },
}));

vi.mock("../src/modules/gym/services/gymRepository.mock", () => ({
  GymRepositoryMock: fallbackMocks,
}));

import { GymRepositoryApi } from "@/modules/gym/services/gymRepository.api";

describe("GymRepositoryApi program persistence", () => {
  beforeEach(() => {
    axiosMocks.isAxiosError.mockReset();
    httpMocks.post.mockReset();
    httpMocks.put.mockReset();
    fallbackMocks.duplicateProgram.mockReset();
    fallbackMocks.saveProgram.mockReset();
  });

  it("falls back to the mock repository when duplicate is unavailable on the API", async () => {
    axiosMocks.isAxiosError.mockReturnValue(true);
    httpMocks.post.mockRejectedValue({
      response: { status: 404, data: { message: "missing route" } },
    });
    fallbackMocks.duplicateProgram.mockResolvedValue(undefined);

    await GymRepositoryApi.duplicateProgram("program-1");

    expect(httpMocks.post).toHaveBeenCalledWith("/gym/programs/program-1/duplicate");
    expect(fallbackMocks.duplicateProgram).toHaveBeenCalledWith("program-1");
  });

  it("falls back to local persistence when saving a program hits a temporary API outage", async () => {
    const program = {
      id: "program-1",
      name: "Upper Lower",
      status: "active" as const,
      weeks: [],
    };

    axiosMocks.isAxiosError.mockReturnValue(true);
    httpMocks.put.mockRejectedValue({
      response: { status: 503, data: { message: "service unavailable" } },
    });
    fallbackMocks.saveProgram.mockResolvedValue(undefined);

    await GymRepositoryApi.saveProgram(program);

    expect(httpMocks.put).toHaveBeenCalledWith("/gym/programs/program-1", program);
    expect(fallbackMocks.saveProgram).toHaveBeenCalledWith(program);
  });

  it("surfaces non-fallback API errors instead of silently writing local data", async () => {
    const program = {
      id: "program-1",
      name: "Upper Lower",
      status: "active" as const,
      weeks: [],
    };

    axiosMocks.isAxiosError.mockReturnValue(true);
    httpMocks.put.mockRejectedValue({
      response: { status: 400, data: { message: "invalid program" } },
    });

    await expect(GymRepositoryApi.saveProgram(program)).rejects.toMatchObject({
      name: "GymApiError",
      message: "invalid program",
    });
    expect(fallbackMocks.saveProgram).not.toHaveBeenCalled();
  });
});
