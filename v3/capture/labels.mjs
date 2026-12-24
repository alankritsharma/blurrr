// The v3 label names, grouped for the labelling page. check_real.mjs reads the same list.
export const GROUPS = [
  { name: "People", tone: "people", labels: [
    ["person", "Name", "n"], ["username", "Username", "u"], ["email", "Email", "e"],
    ["phone", "Phone number", "h"], ["address", "Street address", "a"], ["birthdate", "Birth date", "b"]] },
  { name: "Access", tone: "access", labels: [
    ["password", "Password or passphrase", "p"], ["otp", "One-time code or PIN", "o"], ["api_key", "API key", "k"],
    ["bearer", "Token", "t"], ["cookie", "Cookie", "c"], ["link", "Secret inside a link", "l"],
    ["connection", "Database password", "d"], ["private_key", "Private key", "v"]] },
  { name: "Money and IDs", tone: "money", labels: [
    ["finance", "Card or account number", "f"], ["gov_id", "Government ID", "g"],
    ["customer_id", "Customer number", "m"], ["license_plate", "Licence plate", "r"]] },
  { name: "Anything else", tone: "rest", labels: [
    ["ip", "Public IP address", "i"], ["other", "Other private value", "x"]] },
];
export const LABELS = new Map(GROUPS.flatMap(group =>
  group.labels.map(([id, name, key]) => [id, { name, key, tone: group.tone }])));
export const GOAL = { screens: 200, apps: 15 };
