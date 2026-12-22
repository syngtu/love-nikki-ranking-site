export const CLOTHES_DATE_API_URL = "https://fl2dipdp7vlgrngecb27xlm76m0ensjt.lambda-url.ap-southeast-2.on.aws/";

export type ClothesDateFile = {
  filename: string;
  content: string;
  count: number;
};

export type ClothesDateResult =
  | { ok: true; file: ClothesDateFile }
  | { ok: false; message: string };

function minutesUntil(seconds: number): string {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
}

function rateLimitMessage(retryAfterSeconds: unknown): string {
  return typeof retryAfterSeconds === "number"
    ? `You've reached the limit of 5 requests in 20 minutes. Try again in ${minutesUntil(retryAfterSeconds)}.`
    : "You've reached the limit of 5 requests in 20 minutes. Try again later.";
}

export async function requestClothesDate(
  email: string,
  password: string,
): Promise<ClothesDateResult> {
  if (!CLOTHES_DATE_API_URL) {
    return { ok: false, message: "This tool isn't available yet." };
  }

  let response: Response;
  try {
    response = await fetch(CLOTHES_DATE_API_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    return { ok: false, message: "Couldn't reach the server. Check your connection and try again." };
  }

  const body = await response.json().catch(() => ({}));
  if (response.ok) {
    return { ok: true, file: body as ClothesDateFile };
  }
  return { ok: false, message: errorMessageForStatus(response.status, body.retry_after_seconds) };
}

function errorMessageForStatus(status: number, retryAfterSeconds: unknown): string {
  switch (status) {
    case 400:
      return "Enter a valid email address and password.";
    case 401:
      return "Login failed. Check your email and password, and that email/password login is enabled on your account.";
    case 429:
      return rateLimitMessage(retryAfterSeconds);
    case 502:
      return "Couldn't reach the Love Nikki servers. Please try again later.";
    default:
      return "Something went wrong. Please try again later.";
  }
}

export function downloadTextFile(filename: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "application/octet-stream" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export const POTENTIAL_RANKS_API_URL = "https://fi6szv5wkdoknqnvv5rr4j7bpe0qcmwt.lambda-url.ap-southeast-2.on.aws/";

const MAX_CLOTHES_DATE_BYTES = 4_000_000;

export type PotentialRanksModeSummary = {
  current_points: number;
  potential_points: number;
  points_jump: number;
  current_rank: number | null;
  potential_rank: number | null;
  rank_jump: number | null;
};

export type PotentialRanksMode = "story" | "commission";

export type PotentialRanks = {
  summary: Record<PotentialRanksMode, PotentialRanksModeSummary>;
  csv: Record<PotentialRanksMode, string>;
};

export type PotentialRanksResult =
  | { ok: true; potentialRanks: PotentialRanks; accountId: string }
  | { ok: false; message: string };

function accountIdFromFileName(fileName: string): string | undefined {
  return fileName.match(/clothes_date(\d+)/)?.[1];
}

export async function requestPotentialRanks(clothesDateFile: File): Promise<PotentialRanksResult> {
  if (!POTENTIAL_RANKS_API_URL) {
    return { ok: false, message: "This tool isn't available yet." };
  }
  if (clothesDateFile.size > MAX_CLOTHES_DATE_BYTES) {
    return { ok: false, message: "That file is too large to be a clothes_date file." };
  }
  const accountId = accountIdFromFileName(clothesDateFile.name);
  if (!accountId) {
    return { ok: false, message: "The file name must include your account ID, like clothes_date12345678." };
  }

  let response: Response;
  try {
    response = await fetch(POTENTIAL_RANKS_API_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ clothesDate: await clothesDateFile.text(), userId: accountId }),
    });
  } catch {
    return { ok: false, message: "Couldn't reach the server. Check your connection and try again." };
  }

  const body = await response.json().catch(() => ({}));
  if (response.ok) {
    return { ok: true, potentialRanks: body as PotentialRanks, accountId };
  }
  switch (response.status) {
    case 400:
      return { ok: false, message: "That doesn't look like a clothes_date file." };
    case 429:
      return { ok: false, message: rateLimitMessage(body.retry_after_seconds) };
    default:
      return { ok: false, message: "Something went wrong. Please try again later." };
  }
}
