// The switch between the two games. #cut in the address opens the haircut game, #game and #crush open Crush by Kami.
(() => {
  const $ = id => document.getElementById(id);
  const section = $('game');
  const show = name => {
    const cut = name === 'cut';
    if (cut === !$('paneCut').hidden) return;
    if (cut) window.CrushGame?.leave?.();
    else if (section.classList.contains('playing')) $('gameStop').click();
    $('paneCut').hidden = !cut;
    $('paneCrush').hidden = cut;
    $('pickCut').setAttribute('aria-pressed', String(cut));
    $('pickCrush').setAttribute('aria-pressed', String(!cut));
    section.setAttribute('aria-labelledby', cut ? 'game-title' : 'crush-title');
  };
  const fromAddress = () => {
    const name = location.hash.slice(1);
    if (!['game', 'crush', 'cut'].includes(name)) return;
    show(name);
    if (name !== 'game') section.scrollIntoView({ behavior: 'instant' });
  };
  $('pickCrush').addEventListener('click', () => show('crush'));
  $('pickCut').addEventListener('click', () => show('cut'));
  addEventListener('hashchange', fromAddress);
  fromAddress();
  if (document.readyState !== 'complete') addEventListener('load', () => { if (scrollY && Math.abs(section.getBoundingClientRect().top) < innerHeight) fromAddress(); }, { once: true });
})();
