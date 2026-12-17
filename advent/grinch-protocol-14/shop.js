const shop = document.querySelector('.test-shop');
const booked = shop.querySelector('#booked');
const paper = shop.querySelector('#paper');
const promo = shop.querySelector('#promo');
const receipt = shop.querySelector('#receipt');
const entries = shop.querySelector('#entries');

shop.querySelector('#preview-slot').addEventListener('click', () => {
  booked.textContent = 'Afternoon';
});
shop.querySelector('#issue').addEventListener('click', () => {
  receipt.textContent = (paper.checked ? 'Paper' : 'Digital') + ' receipt issued. Promotions ' + (promo.checked ? 'on.' : 'off.');
});
shop.querySelector('#seal').addEventListener('click', () => {
  entries.value = String(Number(entries.value) + 1);
});
document.getElementById('reset-shop').addEventListener('click', () => {
  booked.textContent = 'Morning';
  paper.checked = false;
  promo.checked = true;
  receipt.textContent = '';
  entries.value = '0';
  shop.querySelectorAll('details').forEach(panel => { panel.open = false; });
  document.getElementById('reset-status').textContent = 'Shop restored to its original state.';
});
