// input.js — keyboard and click controls: 1-5 select a hand card,
// Q/W/E play it into a lane, Enter/Space ends the turn, R restarts.

export function bindKeyboard(actions) {
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key >= "1" && key <= "9") actions.selectCard(Number(key) - 1);
    else if (key === "q") actions.playToLane(0);
    else if (key === "w") actions.playToLane(1);
    else if (key === "e") actions.playToLane(2);
    else if (key === "enter" || key === " ") { event.preventDefault(); actions.confirm(); }
    else if (key === "r") actions.restart();
    else if (key === "escape") actions.deselect();
  });
}

export const CONTROL_HINT = "1-5 select · Q/W/E lane · Enter end turn · R restart";
