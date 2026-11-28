import QRCode from "qrcode";

export async function QrCode({ texto, tamanho = 200 }: { texto: string; tamanho?: number }) {
  const svg = await QRCode.toString(texto, { type: "svg", margin: 1, width: tamanho, color: { dark: "#1B1530", light: "#FFFFFF" } });
  return <div className="inline-block rounded-2xl border border-borda bg-white p-2" style={{ width: tamanho + 18 }} dangerouslySetInnerHTML={{ __html: svg }} aria-label="QR code do link" role="img" />;
}
