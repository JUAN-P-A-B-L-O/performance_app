import { http } from "./httpClient";

/**
 * Representa um Pomodoro Group vindo do backend
 */
export type PomodoroGroup = {
  id: string;
  name: string;
  description: string;
};

/**
 * DTOs
 */
export type CreatePomodoroGroupDTO = {
  name: string;
  description: string;
};

export type UpdatePomodoroGroupDTO = {
  name: string;
  description: string;
};

/**
 * GET /pomodoro-groups
 */
export async function listPomodoroGroups(): Promise<PomodoroGroup[]> {
  const { data } = await http.get<PomodoroGroup[]>(
    "/pomodoro-groups"
  );
  return data;
}

/**
 * POST /pomodoro-groups
 */
export async function createPomodoroGroup(
  body: CreatePomodoroGroupDTO
): Promise<PomodoroGroup> {
  const { data } = await http.post<PomodoroGroup>(
    "/pomodoro-groups",
    body
  );
  return data;
}

/**
 * PUT /pomodoro-groups/{id}
 */
export async function updatePomodoroGroup(
  groupId: string,
  body: UpdatePomodoroGroupDTO
): Promise<PomodoroGroup> {
  const { data } = await http.put<PomodoroGroup>(
    `/pomodoro-groups/${groupId}`,
    body
  );
  return data;
}

/**
 * DELETE /pomodoro-groups/{id}
 */
export async function deletePomodoroGroup(
  groupId: string
): Promise<void> {
  await http.delete(`/pomodoro-groups/${groupId}`);
}
