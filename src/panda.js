// The little lost panda (side quest "Panda Rematch"), drawn once and used by both views
const ROWS = [
  '..kk......kk..',
  '.kkkkwwwwkkkk.',
  '.kkwwwwwwwwkk.',
  '..wwwwwwwwww..',
  '..wkkwwwwkkw..',
  '..wkgwwwwgkw..',
  '..wwwwkkwwww..',
  '..pwwwwwwwwp..',
  '...wwwwwwww...',
  '..kkrrrrrrkk..',
  '.kkkwwrrwwkkk.',
  '.kk.wwwwww.kk.',
  '...kkwwwwkk...',
  '...kkk..kkk...',
];
const COLORS = { k: '#23202b', w: '#fbf7ee', g: '#ffffff', p: '#f4a6b5', r: '#d6303a' };

let canvas = null;
export function pandaCanvas() {
  if (canvas) return canvas;
  canvas = document.createElement('canvas');
  canvas.width = canvas.height = ROWS.length;
  const ctx = canvas.getContext('2d');
  ROWS.forEach((row, y) => [...row].forEach((ch, x) => {
    if (COLORS[ch]) { ctx.fillStyle = COLORS[ch]; ctx.fillRect(x, y, 1, 1); }
  }));
  return canvas;
}

let url = null;
export const pandaUrl = () => (url ||= pandaCanvas().toDataURL());
