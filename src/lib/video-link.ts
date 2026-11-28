/** Aceita só links do YouTube, Google Drive ou Instagram. Retorna o link limpo ou null. */
export function validarLinkVideo(bruto: string): string | null {
  const v = (bruto ?? "").trim();
  if (!v || v.length > 500) return null;
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const h = u.hostname.toLowerCase().replace(/^www\.|^m\./, "");
  const ok = ["youtube.com", "youtu.be", "music.youtube.com", "drive.google.com", "instagram.com"].includes(h);
  if (!ok) return null;
  u.protocol = "https:";
  return u.toString();
}

export function idYoutube(link: string): string | null {
  try {
    const u = new URL(link);
    const h = u.hostname.replace(/^www\.|^m\./, "");
    if (h === "youtu.be") return u.pathname.slice(1) || null;
    if (h.endsWith("youtube.com")) {
      if (u.searchParams.get("v")) return u.searchParams.get("v");
      const m = u.pathname.match(/\/(shorts|embed|live)\/([\w-]+)/);
      return m?.[2] ?? null;
    }
  } catch {}
  return null;
}
