// barcode from a photo (works on iPhone, where the browser has no built-in reader):
// opens the camera / photo picker, reads the code with BarcodeDetector when the browser has it, else zxing (lib/zxing.min.js, Apache-2.0)
window.scanBarcode = () => new Promise(done => {
  const inp = document.createElement("input");
  inp.type = "file"; inp.accept = "image/*"; inp.capture = "environment";
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return done(null);
    const url = URL.createObjectURL(f), img = new Image(); img.src = url;
    try { await img.decode(); done(await readCode(img)); } catch { done(null); } finally { URL.revokeObjectURL(url); }
  };
  inp.click();
});
async function readCode(img) {
  if ("BarcodeDetector" in window) { try { const r = await new BarcodeDetector().detect(img); if (r[0]) return r[0].rawValue; } catch {} }
  if (!window.ZXing) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "lib/zxing.min.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
  // phone photos are big: shrink so zxing is fast, and try the image turned too
  for (const rot of [0, 90]) {
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
    const c = document.createElement("canvas"); [c.width, c.height] = rot ? [h, w] : [w, h];
    const x = c.getContext("2d"); if (rot) { x.translate(h, 0); x.rotate(Math.PI / 2); } x.drawImage(img, 0, 0, w, h);
    try {
      const src = new ZXing.HTMLCanvasElementLuminanceSource(c), bmp = new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(src));
      const hints = new Map([[ZXing.DecodeHintType.TRY_HARDER, true]]);
      return new ZXing.MultiFormatReader().decode(bmp, hints).getText();
    } catch {}
  }
  return null;
}
