/** Lets navigation nudge the star field without threading refs through the page. */
export const SKY_TRAVEL_EVENT = "sky:travel";

/** `1` = fly into the sky (opening a section), `-1` = pull back out (going home). */
export type SkyDirection = 1 | -1;

export function travelThroughSky(direction: SkyDirection) {
  window.dispatchEvent(
    new CustomEvent<SkyDirection>(SKY_TRAVEL_EVENT, { detail: direction }),
  );
}
