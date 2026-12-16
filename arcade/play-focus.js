// A touch browser may blur the window while the game is still on screen.
// Only actual page lifecycle events should interrupt a touch session.
export function handlePlayFocus(controls, pause, releaseKeys) {
  let touchSession = navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches
  window.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch') touchSession = true
  }, {capture:true, passive:true})

  window.addEventListener('blur', () => {
    if (!touchSession || document.hidden) pause()
    else releaseKeys()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  window.addEventListener('pagehide', pause)

  // Limit suppression to the play surface. Links and menus keep native actions.
  for (const surface of [controls, document.querySelector('#game, #field')]) {
    surface.addEventListener('contextmenu', event => {
      if (touchSession && !controls.hidden) event.preventDefault()
    })
  }
}
