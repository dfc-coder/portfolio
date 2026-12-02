import { gsap, ScrollTrigger } from "../motion/gsap";

export const mountCydInspiredMotion = () => {
  const root = document.querySelector<HTMLElement>(".cyd-home");
  if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return () => undefined;
  }

  const context = gsap.context(() => {
    root.querySelectorAll<HTMLElement>("[data-reveal]").forEach((element) => {
      gsap.fromTo(
        element,
        { y: 28, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          immediateRender: false,
          duration: 0.78,
          ease: "power3.out",
          scrollTrigger: {
            trigger: element,
            start: "top 88%",
            once: true,
          },
        },
      );
    });

    const image = root.querySelector<HTMLElement>(".cyd-hero__image");
    if (image) {
      gsap.to(image, {
        yPercent: 7,
        ease: "none",
        scrollTrigger: {
          trigger: ".cyd-hero",
          start: "top top",
          end: "bottom top",
          scrub: 0.8,
        },
      });
    }
  }, root);

  ScrollTrigger.refresh();
  return () => context.revert();
};
