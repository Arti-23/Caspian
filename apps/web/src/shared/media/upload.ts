export const imageTypes = ["image/jpeg", "image/png", "image/webp"] as const;

export async function uploadManagementMedia(file: File): Promise<{ id: string; kind: "image" | "video" }> {
  const response = await fetch("/gestion/media", { method: "POST", body: file, headers: { "Content-Type": file.type } });
  if (response.status === 413) throw new Error("El archivo supera los 4 MB.");
  if (response.status === 415) throw new Error("Revisá el formato del archivo o la duración del video.");
  if (!response.ok) throw new Error("No pudimos cargar el archivo.");
  return response.json();
}
