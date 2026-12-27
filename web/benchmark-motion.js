// Adapted from Anarki UI 0.5.0's hemograph/product.js benchmark reveal.
// Each timing counter follows the same animation as its bar, in milliseconds.
function burst(origin, kind = "number") {
  const finale = kind === "finale";
  const impact = kind === "bar";
  const count = finale
    ? innerWidth < 600
      ? 90
      : 180
    : impact
      ? 22
      : innerWidth < 600
        ? 32
        : 70;
  const radius = finale
    ? Math.min(innerWidth * 0.42, 590)
    : impact
      ? Math.min(innerWidth * 0.1, 125)
      : Math.min(innerWidth * 0.21, 390);
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const dot = document.createElement("i");
    // Keep the big hit visible even at the right edge of the chart.
    const angle =
      finale && i % 4
        ? Math.PI * (0.5 + Math.random())
        : Math.random() * Math.PI * 2;
    const reach = radius * (0.36 + 0.7 * Math.random());
    const x = Math.cos(angle) * reach;
    const y = Math.sin(angle) * reach * 0.61 - 0.0714 * x;
    const size = 2 + Math.random() * radius * 0.022;
    dot.style.width = size + "px";
    const flight = dot.animate(
      [
        { transform: "translate(0,0) scale(.5)", opacity: 0 },
        { opacity: 1, offset: 0.06 },
        {
          transform: "translate(" + x * 0.82 + "px," + y * 0.82 + "px)",
          opacity: 0.95,
          offset: 0.48,
        },
        {
          transform:
            "translate(" + x + "px," + (y + radius * 0.12) + "px) scale(.15)",
          opacity: 0,
        },
      ],
      {
        duration: finale
          ? 780 + Math.random() * 690
          : impact
            ? 320 + Math.random() * 300
            : 720 + Math.random() * 540,
        easing: "cubic-bezier(.16,.5,.38,1)",
      },
    );
    flight.onfinish = () => {
      dot.remove();
      if (!origin.childElementCount) origin.remove();
    };
    fragment.append(dot);
  }
  origin.append(fragment);
}

export function benchmarkMotion(scores) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false, frame;
  function settle() {
    cancelAnimationFrame(frame);
    for (const animation of scores.getAnimations({subtree:true})) animation.cancel();
    for (const impact of scores.querySelectorAll('.impact')) impact.remove();
    for (const counter of scores.querySelectorAll('[data-final]')) {
      counter.textContent = counter.dataset.final;
    }
  }
  function impact(parent, kind) {
    const tip = document.createElement('span');
    tip.className = 'impact';
    tip.setAttribute('aria-hidden', 'true');
    parent.append(tip);
    burst(tip, kind);
  }
  function reveal(quick = true) {
    if (!inView || reduced.matches) return;
    const duration = quick ? 700 : 1750;
    const start = performance.now();
    const ratios = [...scores.querySelectorAll('[data-ratio]')];
    const fired = new Set();
    let delay = quick ? 0 : 280;
    const counters = [];
    scores.querySelectorAll('.track div').forEach((bar, i) => {
      const counter = bar.parentElement.previousElementSibling.querySelector('[data-ms]');
      if (!counter) return;
      const finale = bar.parentElement.classList.contains('primary');
      const travel = (quick ? [240,350,550] : [550,810,1240])[i];
      const recoil = finale ? 420 : quick ? 160 : 290;
      const run = bar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{
        duration:travel, delay, fill:'both', easing:'cubic-bezier(.42,.12,.76,.48)'
      });
      delay += travel + recoil;
      const ms = Number(counter.dataset.ms);
      counters.push(() => {
        const progress = run.effect.getComputedTiming().progress ?? 0;
        const text = (ms * progress).toFixed(3);
        if (counter.textContent !== text) counter.textContent = text;
        if (progress < 1) return true;
        run.cancel();
        bar.animate([
          {transform:finale ? 'scaleY(2.6)' : 'scaleY(1.6)',offset:0},
          {transform:'scaleY(.75)',offset:.28},
          {transform:'scaleY(1.14)',offset:.58},
          {transform:'scaleY(1)'}
        ],{duration:recoil,easing:'ease-out'});
        impact(bar, finale ? 'finale' : 'bar');
        return false;
      });
    });
    function tick(now) {
      const t = (now-start)/duration;
      ratios.forEach((counter,i) => {
        const p = Math.max(0,Math.min(1,t-i*.12));
        const text = (Number(counter.dataset.ratio)*(1-(1-p)**2)).toFixed(2);
        if (counter.textContent !== text) counter.textContent = text;
        if (!quick && p>=.72 && !fired.has(i)) {
          fired.add(i);
          impact(counter.parentElement,'number');
        }
      });
      for (let i=counters.length-1;i>=0;i--) {
        if (!counters[i]()) counters.splice(i,1);
      }
      if ((ratios.length && t<1.12) || counters.length) frame=requestAnimationFrame(tick);
    }
    tick(start);
  }
  new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio>=.18 && !inView) {
      inView=true;
      reveal(false);
    } else if (!entry.isIntersecting && inView) {
      inView=false;
      settle();
    }
  },{threshold:[0,.18]}).observe(scores);
  reduced.addEventListener('change',settle);
  return {settle,reveal};
}
