import {Inputs} from '../arcade/inputs.js'
export class TouchFlight {
  constructor(isPlaying, roll) {
    this.controls = document.querySelector('#touch-controls')
    this.stick = document.querySelector('#joystick')
    this.lockButton = document.querySelector('#touch-lock')
    this.buttons = [...this.controls.querySelectorAll('[data-action]')]
    this.pressed = new Map()
    this.inputs = new Inputs()
    this.reset()

    this.stick.addEventListener('pointerdown', event => {
      if (!isPlaying() || this.pointer != null || event.button !== 0) return
      event.preventDefault()
      this.pointer = event.pointerId
      this.stick.setPointerCapture(event.pointerId)
      this.updateStick(event)
    })
    this.stick.addEventListener('pointermove', event => {
      if (this.pointer === event.pointerId) this.updateStick(event)
    })

    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      this.stick.addEventListener(type, event => {
        if (this.pointer === event.pointerId) {
          if(type==='pointerup' && this.steering && this.unsampled)
            this.flick={yaw:this.yaw,pitch:this.pitch}
          this.neutral()
        }
      })
    }

    for (const button of this.buttons) {
      button.addEventListener('click', e=>{
        if(e.detail||!isPlaying())return
        if(button.dataset.action==='roll')roll()
        else {this.inputs.down(button,button.dataset.action);this.inputs.up(button)}
      })
      button.addEventListener('pointerdown', event => {
        if (!isPlaying() || event.button !== 0) return
        event.preventDefault()
        button.setPointerCapture(event.pointerId)
        this.inputs.down(event.pointerId,button.dataset.action)
        this.pressed.set(event.pointerId, button)
        button.dataset.held = ''
        if (button.dataset.action === 'roll') roll()
      })
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        button.addEventListener(type, event => {
          if(!this.pressed.delete(event.pointerId))return
          if(type==='pointerup')this.inputs.up(event.pointerId)
          else this.inputs.cancel(event.pointerId)
          if (![...this.pressed.values()].includes(button)) delete button.dataset.held
        })
      }
    }

    this.lockButton.addEventListener('click', () => {
      if (!isPlaying()) return
      this.locked = !this.locked
      this.updateLock()
    })
  }

  get steering() { return this.yaw !== 0 || this.pitch !== 0 }
  get fire() { return this.holding('fire') }
  get boost() { return this.holding('boost') }

  holding(action) {
    return [...this.pressed.values()].some(button => button.dataset.action === action)
  }

  updateStick(event) {
    this.unsampled=true;this.flick=null
    const bounds = this.stick.getBoundingClientRect()
    const radius = bounds.width * .31
    const dx = (event.clientX - bounds.left - bounds.width / 2) / radius
    const dy = (event.clientY - bounds.top - bounds.height / 2) / radius
    const magnitude = Math.hypot(dx, dy)
    const limit = Math.max(1, magnitude)
    this.stick.style.setProperty('--stick-x', dx / limit * radius + 'px')
    this.stick.style.setProperty('--stick-y', dy / limit * radius + 'px')
    this.stick.dataset.active = ''
    const strength = Math.max(0, (Math.min(1, magnitude) - .13) / .87) ** 1.3
    this.yaw = magnitude ? dx / magnitude * strength * .75 : 0
    this.pitch = magnitude ? -dy / magnitude * strength * .75 : 0
  }

  neutral() {
    this.pointer = null
    this.yaw = this.pitch = 0
    this.stick.style.removeProperty('--stick-x')
    this.stick.style.removeProperty('--stick-y')
    delete this.stick.dataset.active
  }

  updateLock() {
    this.lockButton.setAttribute('aria-pressed', String(this.locked))
  }

  reset() {
    this.neutral()
    this.inputs.reset();this.flick=null
    this.pressed.clear()
    for (const button of this.buttons) delete button.dataset.held
    this.locked = false
    this.updateLock()
  }

  show(visible) {
    this.reset()
    this.controls.hidden = !visible
  }
}
