import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { taskApi } from "@/features/tasks/api/taskApi";

const workspace = createSlice({
  name: "workspace",
  initialState: {
    name: "",
    username: "",
    canImport: false,
    today: "",
    collapsed: false,
    menuOpen: false,
    settingsOpen: false,
  },
  reducers: {
    setName(state, action: PayloadAction<string>) {
      state.name = action.payload;
    },
    setToday(state, action: PayloadAction<string>) {
      state.today = action.payload;
    },
    toggleSidebar(state) {
      state.collapsed = !state.collapsed;
    },
    showMenu(state, action: PayloadAction<boolean>) {
      state.menuOpen = action.payload;
    },
    showSettings(state, action: PayloadAction<boolean>) {
      state.settingsOpen = action.payload;
    },
  },
});

export const { setName, setToday, toggleSidebar, showMenu, showSettings } = workspace.actions;

export function makeStore(today: string, username: string, canImport: boolean) {
  const name =
    username === "student" ? "Abhishek" : username.charAt(0).toUpperCase() + username.slice(1);
  return configureStore({
    reducer: { workspace: workspace.reducer, [taskApi.reducerPath]: taskApi.reducer },
    middleware: (getDefault) => getDefault().concat(taskApi.middleware),
    preloadedState: {
      workspace: { ...workspace.getInitialState(), today, username, name, canImport },
    },
  });
}
export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
