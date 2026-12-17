import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { dateKey } from "../dates";
import type { Task, TaskInput } from "../types/task.types";

const fetchTasks = fetchBaseQuery({
  baseUrl: "/api/tasks",
  prepareHeaders(headers) {
    headers.set("x-study-day", dateKey());
    return headers;
  },
});
export const taskApi = createApi({
  reducerPath: "taskApi",
  async baseQuery(args, api, extraOptions) {
    const result = await fetchTasks(args, api, extraOptions);
    if (result.error?.status === 401 && typeof window !== "undefined") window.location.reload();
    return result;
  },
  tagTypes: ["Task", "TaskList"],
  refetchOnFocus: true,
  endpoints: (build) => ({
    getTasks: build.query<Task[], void>({
      query: () => "",
      providesTags: ["TaskList"],
    }),
    getTask: build.query<Task, string>({
      query: (id) => encodeURIComponent(id),
      keepUnusedDataFor: 0,
      providesTags: (_data, _error, id) => [{ type: "Task", id }],
    }),
    createTask: build.mutation<Task, TaskInput>({
      query: (body) => ({ url: "", method: "POST", body }),
      invalidatesTags: ["TaskList"],
    }),
    updateTask: build.mutation<Task, { id: string; changes: Partial<TaskInput> }>({
      query: ({ id, changes }) => ({ url: encodeURIComponent(id), method: "PATCH", body: changes }),
      invalidatesTags: (_data, _error, { id }) => ["TaskList", { type: "Task", id }],
    }),
    deleteTask: build.mutation<void, string>({
      query: (id) => ({ url: encodeURIComponent(id), method: "DELETE" }),
      invalidatesTags: ["TaskList"],
    }),
  }),
});

export const {
  useGetTasksQuery,
  useGetTaskQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
} = taskApi;

export function errorMessage(error: unknown) {
  if (error && typeof error === "object" && "data" in error) {
    const data = error.data;
    if (data && typeof data === "object" && "error" in data && typeof data.error === "string")
      return data.error;
  }
  return "Could not reach the task manager. Please try again.";
}
