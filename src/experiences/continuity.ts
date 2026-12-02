import { mountCursor } from "./cursor";
import { mountSectionTransition } from "./section-transition";

export { transitionSectionNavigation } from "./section-transition";

/** Cross-chapter continuity: the section transition and the custom cursor. */
export const mountVisualContinuity = () => {
  const portfolio = document.querySelector<HTMLElement>(".ref-portfolio");
  if (!portfolio) return () => undefined;

  const sectionTransition = mountSectionTransition(portfolio);
  const unmountCursor = mountCursor();

  return () => {
    unmountCursor();
    sectionTransition?.destroy();
  };
};
