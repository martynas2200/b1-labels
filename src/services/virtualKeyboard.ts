export interface VirtualKeyboardOptions {
  initialValue?: string;
  onValueChange?: (value: string) => void;
  onConfirm?: (value: string) => void;
  onCancel?: () => void;
  placeholder?: string;
  title?: string;
  maxLength?: number;
  allowDecimal?: boolean;
}

export interface VirtualKeyboardScope {
  value: string;
  replaceInitialValue?: boolean;
  visible: boolean;
  title: string;
  placeholder: string;
  key: (input: string) => void;
  confirm: () => void;
  cancel: () => void;
  hide: () => void;
  i18n: (key: string) => string;
}

export class VirtualKeyboard {
  options: VirtualKeyboardOptions
  scope: VirtualKeyboardScope
  i18nFunction: (key: string) => string

  constructor(
    options: VirtualKeyboardOptions = {},
    i18nFunction: (key: string) => string,
  ) {
    this.i18nFunction = i18nFunction
    this.options = {
      initialValue: '',
      placeholder: '',
      title: 'Enter Value',
      maxLength: 10,
      allowDecimal: true,
      ...options,
    }

    this.scope = {
      value: this.options.initialValue || '',
      replaceInitialValue:
        this.options.initialValue !== undefined &&
        this.options.initialValue !== null,
      visible: false,
      title: this.options.title || 'Enter Value',
      placeholder: this.options.placeholder || '',
      key: this.handleKey.bind(this),
      confirm: this.handleConfirm.bind(this),
      cancel: this.handleCancel.bind(this),
      hide: this.hide.bind(this),
      i18n: this.i18nFunction,
    }
  }

  getScope(): VirtualKeyboardScope {
    return this.scope
  }

  show(): void {
    this.scope.visible = true
    this.scope.value = ''
  }

  hide(): void {
    this.scope.visible = false
  }

  handleKey(input: string): void {
    if (input === 'd') {
      // Delete/backspace
      this.scope.value = this.scope.value.slice(0, -1)
    } else if (input === 'c') {
      // Clear
      this.scope.value = ''
    } else if (input === '.') {
      // Decimal point
      if (this.options.allowDecimal && !this.scope.value.includes('.')) {
        this.scope.value += input
      }
    } else if (/^\d$/.test(input)) {
      // Numeric input
      if (this.scope.replaceInitialValue) {
        this.scope.value = input
        this.scope.replaceInitialValue = false
      } else if (
        !this.options.maxLength ||
        this.scope.value.length < this.options.maxLength
      ) {
        this.scope.value += input
      }
    }

    // Trigger change callback
    if (this.options.onValueChange) {
      this.options.onValueChange(this.scope.value)
    }
  }

  handleConfirm(): void {
    if (this.options.onConfirm) {
      this.options.onConfirm(this.scope.value)
    }
    this.hide()
  }

  handleCancel(): void {
    if (this.options.onCancel) {
      this.options.onCancel()
    }
    this.hide()
  }

  setValue(value: string): void {
    this.scope.value = value
    if (this.options.onValueChange) {
      this.options.onValueChange(this.scope.value)
    }
  }

  getValue(): string {
    return this.scope.value
  }

  updateOptions(newOptions: Partial<VirtualKeyboardOptions>): void {
    this.options = { ...this.options, ...newOptions }
    this.scope.title = this.options.title || 'Enter Value'
    this.scope.placeholder = this.options.placeholder || ''
  }
}
