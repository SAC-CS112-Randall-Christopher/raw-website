export const analyticsPreferenceKey = "raw-google-analytics-v1";

type Choice = "allowed" | "declined";
let temporaryChoice: Choice | undefined;

export function googleAnalyticsPreference(): Choice | "unselected" {
  if (temporaryChoice) return temporaryChoice;
  try {
    const choice = localStorage.getItem(analyticsPreferenceKey);
    if (choice === "allowed" || choice === "declined") return choice;
  } catch { /* Keep the default when browser storage is unavailable. */ }
  return "unselected";
}

export function saveAnalyticsPreference(choice: Choice): void {
  temporaryChoice = undefined;
  try {
    localStorage.setItem(analyticsPreferenceKey, choice);
  } catch {
    temporaryChoice = choice;
  }
}
