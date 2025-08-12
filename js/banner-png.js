export async function svgToPngDataUrl(svgUrl, width, height) {
  const img = await new Promise((resolve, reject) => {
    const i = new Image();
    i.crossOrigin = 'anonymous';
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = svgUrl;
  });
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  try {
    return canvas.toDataURL('image/png');
  } catch (e) {
    throw e;
  }
}

export async function hydrateBannerImgs() {
  const nodes = document.querySelectorAll('img.banner-to-png[data-src-svg]');
  await Promise.all(Array.from(nodes).map(async (node) => {
    const url = node.getAttribute('data-src-svg');
    const w = Number(node.getAttribute('data-png-width')) || 1200;
    const h = Number(node.getAttribute('data-png-height')) || 400;
    try {
      const dataUrl = await svgToPngDataUrl(url, w, h);
      node.src = dataUrl;
    } catch (e) {
      node.src = url; // graceful fallback to SVG if conversion is blocked
    }
  }));
}