export const CLOTHES_DATE_API_URL = "";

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
  if (response.status === 429 && typeof body.retry_after_seconds === "number") {
    return {
      ok: false,
      message: `You've reached the limit of 5 requests in 20 minutes. Try again in ${minutesUntil(body.retry_after_seconds)}.`,
    };
  }
  return {
    ok: false,
    message: typeof body.error === "string" ? body.error : "Something went wrong. Please try again later.",
  };
}

export function downloadTextFile(filename: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "application/octet-stream" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
