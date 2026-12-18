// Gavel & Gold — keyboard controls: 1-5 play a hand card, F folds the
// lot, Enter/Space starts, R restarts. Clicks are delegated in main.js.

export function bindKeyboard(actions) {
  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key >= "1" && key <= "5") actions.playCard(Number(key) - 1);
    else if (key === "f") actions.fold();
    else if (key === "r") actions.restart();
    else if (key === "enter" || key === " ") actions.confirm();
  });
}
