const timeline = document.querySelector('nav[aria-label="Историски периоди"]');
timeline.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link) return;
  event.preventDefault();
  const card = document.querySelector(link.hash);
  card.open = true;
  location.hash = link.hash;
  card.querySelector('summary').focus();
});
