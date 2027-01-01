export type Session = {
  kind: "sample" | "new";
  name: string;
  handle: string;
  message: string;
  link: string;
  entryId?: string;
  total: number;
};

const KEY = "haihimmat.session";

export function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function writeSession(session: Session | null) {
  if (!session) localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, JSON.stringify(session));
}

export const SAMPLE_ACCOUNT: Session = {
  kind: "sample",
  name: "Nia Calder",
  handle: "@niacalder",
  message: "Sample account used only in this preview.",
  link: "https://example.com/nia-calder",
  entryId: "nia-calder",
  total: 36500,
};
