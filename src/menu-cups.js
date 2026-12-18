// Iced or hot: a drink that comes both ways has one entry, and its "Iced / Hot" buttons swap the cup.

const drinkList = document.querySelector('.menu-content');
if (drinkList) {
  drinkList.addEventListener('click', event => {
    const button = event.target.closest('.drink-forms button[data-form]');
    if (button) showForm(button.closest('.menu-drink'), button.dataset.form);
  });
}

// Show one form (iced or hot) of a drink: its cup and its pressed button.
function showForm(drink, form) {
  drink.dataset.show = form;
  for (const button of drink.querySelectorAll('.drink-forms button')) {
    button.setAttribute('aria-pressed', String(button.dataset.form === form));
  }
}
