// Fixes for one video's set that are on only with the reference Shorts look (page.js, query sz; fix=0 turns them off).
// They are found by the take's video name, so no other video is touched. Phase R5, 2026-12-23.
//   hide  a set object the camera of these frames shows only as a sliver at the frame's edge, or that reads as a
//         fault there. The object is not drawn for the camera on frames from..to; it still casts its shadow.
export const SET_FIXES = {
  '23_sea_train_long_legs': {
    hide: [
      // Story 3, 2026-12-25: the beach is seen from the same side until the storm's whip, so the ranges now run 0-546
      // (parts hook to calm). Check the names again after the set is built with the steamer (they are numbered in build order).
      // Camera round 3, 2026-12-23: frames 0-350 are ONE shot with no cut (the shore shot, takes.ts SZ_SHORE; the next
      // cut is 351). A hide that began or ended inside it would pop wherever the object is in the picture, so every
      // range below is the whole shot. Names checked against the export of 22:31 (booth added): unchanged.
      //
      // beach hut (paint_hut_h45, x 10.2..12.2, z -0.6..1.8): 4.3 m in front of the opening lens and 2.4 m in front of
      // the ticket stall's lens, it covers the stall's right half (x 867.. on frame 0, x 813.. on 88; in the picture on
      // 0-112). Its near corner also stands 0.1-0.4 m inside the stall's awning corner. Its shadow is still cast: the
      // set should lose or move this hut (out/NEEDS_BOOTH.md)
      { name: /^Mesh_0\.011$/, from: 0, to: 546 },
      // no boat on the sea while the camera moves behind people: the six sail boats 85-150 m out (in the picture on
      // 0-132, 84-205, 197-251 and 300-350 between them) and the two moored boats 26-33 m out (215-241)
      { name: /^Mesh_0\.(19[7-9]|20[0-2])$/, from: 0, to: 546 },
      { name: /^Mesh_0\.19[34]$/, from: 0, to: 546 },
      // (the cyan-roofed hut Mesh_0.010, hidden on 251-350 for the old legs shot, is never in this shot's picture)
    ],
  },
};
