export const INTRO_KEY = "ng-intro-seen";

/** Runs before paint (root layout) and decides whether the home intro plays, so returning visitors never see a flash. */
export const introGateScript = `try{var r=location.pathname!=='/'||matchMedia('(prefers-reduced-motion: reduce)').matches;if(!r&&!sessionStorage.getItem('${INTRO_KEY}'))document.documentElement.dataset.intro='play'}catch(e){}`;
