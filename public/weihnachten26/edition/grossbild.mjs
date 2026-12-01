// Both dimensions matter on touch devices. Turning a phone sideways must keep
// its approved presentation even when the viewport becomes wider than 700 px.
export const largeScreenQuery =
  '(min-width: 701px) and (min-height: 560px), (min-width: 1000px) and (pointer: fine)';

const panorama = {file: 'deck-panorama.webp', publicURL: './edition/deck-panorama.webp'};
const landscapeDoors = [
  // Day, left, top, width and height in the illustrated part of the market.
  [17, 3, 5, 12, 10],   [16, 23, 1, 13, 12], [3, 42, 3, 11, 12],
  [15, 64, 5, 13, 11],  [6, 86, 2, 11, 12],
  [14, 1, 23, 13, 12],  [18, 22, 20, 11, 12],
  [13, 63, 23, 14, 11], [23, 83, 21, 13, 13],
  [7, 6, 42, 11, 12],   [10, 24, 40, 12, 12],
  [2, 65, 41, 12, 13],  [20, 86, 44, 11, 11],
  [12, 2, 65, 13, 11],  [11, 23, 61, 12, 13], [22, 43, 64, 12, 11],
  [5, 65, 62, 13, 12],  [19, 84, 65, 13, 11],
  [8, 5, 84, 11, 12],   [9, 23, 82, 13, 12],  [1, 41, 85, 13, 12],
  [4, 63, 83, 12, 13],  [21, 86, 84, 11, 12],
  [24, 37, 19, 20, 37],
].map(([day, x, y, w, h]) => ({day, x, y, w, h}));

export function marketView(width, height, covers) {
  const upright = width < height;
  const panoramic = width / height > 1.52;
  const source = upright ? covers.portrait : panoramic ? panorama : covers.landscape;
  const iw = panoramic ? 2103 : source.w, ih = panoramic ? 748 : source.h;
  const scale = Math.max(width / iw, height / ih);
  const w = iw * scale, h = ih * scale;
  // On a squarer landscape tablet keep the rider, on an ultrawide keep the star.
  const x = (width - w) * (upright || panoramic ? .5 : .92);
  const y = (height - h) * (upright ? .48 : .035);
  const margin = Math.min(24, width * .022);
  const left = Math.max(0, x + (panoramic ? .21 * w : 0)) + margin;
  const right = Math.min(width, x + (panoramic ? .755 : 1) * w) - margin;
  const top = Math.min(120, Math.max(62, height * .123));
  const bottom = height - Math.min(54, Math.max(31, height * .055));
  const tree = x + w * (upright ? .443 : panoramic ? .46 : .467);
  return {
    source, upright, image: {x, y, w, h},
    board: {left, top, width: right - left, height: bottom - top},
    treeCenter: Math.max(38, Math.min(58, (tree - left) * 100 / (right - left))),
  };
}

export function marketDoors(view, portraitDoors) {
  const doors = view.upright ? portraitDoors : landscapeDoors;
  const originalCenter = view.upright ? 49.5 : 47;
  const center = view.treeCenter;
  const place = x => x <= originalCenter
    ? x * center / originalCenter
    : center + (x - originalCenter) * (100 - center) / (100 - originalCenter);
  return doors.map(door => ({...door, x: place(door.x), w: place(door.x + door.w) - place(door.x)}));
}
