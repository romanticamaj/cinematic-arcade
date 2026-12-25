// A touch browser may blur the window while the game is still on screen.
// Only actual page lifecycle events should interrupt a touch session.
export function handlePlayFocus(controls, pause, releaseKeys) {
  // A laptop with a touch screen still starts as a desktop session: only a coarse primary pointer,
  // or a real touch, marks the session as handheld. Otherwise Alt+Tab would leave the game running.
  let touchSession = matchMedia('(pointer: coarse)').matches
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
