import { VirtualKeyboard, VirtualKeyboardOptions } from './virtualKeyboard'
import { ModalService } from './modal'
import { i18n } from './i18n'
import virtualKeyboardHTML from '../html/virtualKeyboard.html'

export class VirtualKeyboardService {
  modalService: ModalService

  constructor(modalService: ModalService) {
    this.modalService = modalService
  }

  prompt(
    title: string,
    placeholder?: string,
    initialValue?: string,
    options: Partial<VirtualKeyboardOptions> = {},
  ): Promise<string | null> {
    return new Promise((resolve) => {
      const keyboard = new VirtualKeyboard(
        {
          title,
          placeholder: placeholder || '',
          initialValue: initialValue || '',
          maxLength: 10,
          allowDecimal: true,
          ...options,
          onConfirm: (value: string) => {
            resolve(value)
          },
          onCancel: () => {
            resolve(null)
          },
        },
        i18n,
      )

      const keyboardScope = keyboard.getScope()

      this.modalService
        .showModal({
          template: virtualKeyboardHTML(i18n),
          scopeProperties: keyboardScope,
          size: 'sm',
        })
        .then(() => {
          keyboard.show()
        })
        .catch(() => {
          resolve(null)
        })
    })
  }

  promptQuantity(
    itemName: string,
    initialValue?: string,
  ): Promise<string | null> {
    return this.prompt(
      `${i18n('enterQuantityFor')} ${itemName}`,
      i18n('quantity'),
      initialValue,
      {
        maxLength: 6,
        allowDecimal: false,
      },
    )
  }

  promptWeight(
    itemName: string,
    initialValue?: string,
  ): Promise<string | null> {
    return this.prompt(
      `${i18n('enterWeightFor')} ${itemName}`,
      `${i18n('weight')} (g)`,
      initialValue,
      {
        maxLength: 8,
        allowDecimal: true,
      },
    )
  }
}
