import all from '../styles/all.scss'
import { i18n } from '../services/i18n'
import { LabelerInterface } from '../labelerInterface'
declare let window: Window

declare let unsafeWindow: any

class LabelsUserscript { //TODO: title 
  private readonly interface = new LabelerInterface()

  constructor() {
    this.init()
    console.debug('LabelsUserscript initialized')
  }

  private init(): void {
    this.addStyles()
    if (
      unsafeWindow.currentUser != null &&
      unsafeWindow.currentUser.name != null &&
      unsafeWindow.currentUser.typeId <= 3
    ) {
      this.addActivateButton()
    } else if (
      unsafeWindow.currentUser != null &&
      unsafeWindow.currentUser.name != null
    ) {
      this.interface.init()
    }
  }

  private addStyles(): void {
    const style = document.createElement('style') as HTMLStyleElement
    style.textContent = all
    document.head.appendChild(style)
  }

  addActivateButton(): boolean {
    const navbarShortcuts = document.querySelector('.breadcrumbs')
    if (navbarShortcuts != null) {
      const button = document.createElement('button')
      button.textContent = i18n('labels')
      button.className = 'btn btn-sm'
      button.addEventListener('click', () => {
        this.interface.init()
      })
      navbarShortcuts.appendChild(button)
    }
    return navbarShortcuts != null
  }

}

window.addEventListener('load', () => {
  void new LabelsUserscript()
})