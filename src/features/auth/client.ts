export async function authRequest(
  action: "signup" | "login" | "logout" | "import",
  body: Record<string, string> = {},
): Promise<string | null> {
  try {
    const response = await fetch("/api/auth/" + action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    if (response.ok && result.ok) return null;
    return result.error || "Please try again.";
  } catch {
    return "Could not reach Studyflow. Check your connection and try again.";
  }
}

// A full navigation drops the previous user's Redux cache and open dialogs.
export function refreshSession(destination: string) {
  if ("BroadcastChannel" in window) {
    const channel = new BroadcastChannel("studyflow-session");
    channel.postMessage("changed");
    channel.close();
  }
  window.location.replace(destination);
}
