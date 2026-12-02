/**
 * Accessibility state shared by the Trajectory and Systems rails (one component, one behaviour):
 * the rail takes focus and the pointer only while it is visible, and the checkpoint of the entry in
 * front is marked as current.
 */
export const syncRailState = (
  rail: HTMLElement,
  items: readonly HTMLElement[],
  position: number,
  visible: boolean,
) => {
  if (rail.inert === visible) rail.inert = !visible;

  const current = Math.round(position);
  items.forEach((item, index) => {
    const isCurrent = visible && index === current;
    if ((item.getAttribute("aria-current") === "true") === isCurrent) return;
    if (isCurrent) item.setAttribute("aria-current", "true");
    else item.removeAttribute("aria-current");
  });
};
