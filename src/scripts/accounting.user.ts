/* eslint-disable @typescript-eslint/no-confusing-void-expression */
/* eslint-disable @typescript-eslint/unbound-method */
import { ModalService } from '../services/modal'
import { Request } from '../services/request'
import adminCSS from '../styles/admin.scss'
import { UINotification } from '../services/notification'
declare const angular: angular.IAngularStatic
declare let window: Window
declare const Chart: any

class AdminExtraFunctionality {
  private wereButtonsAdded: boolean = false
  private readonly notification = new UINotification()
  private currentUrl: string
  constructor() {
    this.currentUrl = window.location.pathname
    this.init()
    void this.handleUrlChange(null, this.currentUrl)

  }

  private init(): void {
    void this.handleUrlChange(null, this.currentUrl)
    this.addStyles()
  }

  private async handleUrlChange(previousUrl: string | null, currentUrl: string, tries: number = 0): Promise<void> {
    if (this.currentUrl != '/login' && !this.wereButtonsAdded) {
      this.wereButtonsAdded = this.addButton('Rodyti antkainius', this.listMarkup.bind(this)) && this.addButton('Peržiūrėti prekės judėjimą', this.goToItemMovement.bind(this))
      // if url contains sales, then we add this button
      if (currentUrl.includes('/warehouse/sales')) {
        this.addButton('Trinti pardavimus', this.deleteSales.bind(this))
      }
      if (!this.wereButtonsAdded && tries < 5) {
        setTimeout(() => {
          void this.handleUrlChange(null, this.currentUrl, tries + 1)
        }, 600)
      }
    }
  }

  private getDataRows(notifyOnFail = true): HTMLElement {
    const dataRows = document.querySelector('.data-rows') as HTMLElement
    if (dataRows == null) {
      if (notifyOnFail) {
        this.notification.error("Įvyko klaida: nepavyko rasti duomenų eilučių")
      }
      throw new Error('Data rows not found')
    }
    return dataRows
  }

  goToItemMovement(): void {
    const dataRows = this.getDataRows()
    const controller = angular.element(dataRows).controller()
    const item = (controller.data ?? controller.grid.data).filter((item: any) => item._select).pop()
    if (item == null) {
      this.notification.error('Pasirinkite prekę')
      return
    }
    if (item.id == null && item.itemId == null) {
      this.notification.error('Prekės ID nerastas')
      return
    }
    const url = new URL('/lt/My-Accounting/warehouse/item-movement', window.location.origin)
    url.searchParams.append('itemId', item.itemId ?? item.id)
    url.searchParams.append('itemName', item.name ?? item.itemName)
    url.searchParams.append('warehouseId', '1')
    url.searchParams.append('warehouseName', 'Pagrindinis')
    window.open(url.toString(), '_blank')

  }

  calculateMarkup(price: number, cost: number): number {
    return ((price - cost) / cost) * 100
  }

  //TODO: add a markup slider of the reccomended price column
  async listMarkup(): Promise<void> {
    //check if it is a purchase view
    if (window.location.pathname !== '/lt/My-Accounting/purchases/edit' && window.location.pathname !== '/lt/My-Accounting/warehouse/purchases/edit') {
      this.notification.error("Įvyko klaida: ši funkcija veikia tik pirkimo sąskaitų peržiūros lange")
      return
    }
    const controller = angular.element(this.getDataRows()).controller()
    const modal = new ModalService()
    void modal.showModal({
      template: `
      <div class="modal-header">
        <button type="button" class="close" ng-click="closeModal()">&times</button>
        <h4 class="modal-title">Antkainių sąrašas</h4>
      </div>
      <div class="modal-body extd-grid">
        <table class="table table-bordered">
          <thead>
            <tr>
              <th>Pavadinimas</th>
              <th class="width-100-strict">Kaina be PVM</th>
              <th class="width-100-strict">Antkainis</th>
              <th class="width-130-strict">Pardavimo kaina su PVM</th>
              <th class="width-100-strict">Min. kaina 20%</th>
            </tr>
          </thead>
          <tbody>
            <tr ng-repeat="item in data">
              <td>{{ item.itemName }}</td>
              <td>{{ item.priceWithoutVatWithDiscount.toFixed(3) }}</td>
              <td ng-class="{ 'background-white-red': calculateMarkup(item.itemPriceWithVat, item.priceWithoutVatWithDiscount * (1 + (item.vatRate / 100))) < 19.5 }">{{ calculateMarkup(item.itemPriceWithVat, item.priceWithoutVatWithDiscount * (1 + (item.vatRate / 100))).toFixed(2) }}%</td>
              <td>
                <span>{{ item.itemPriceWithVat == null ? "-" : item.itemPriceWithVat }}</span>
                <button class="btn btn-xs btn-primary pull-right" style="margin-left: 10px;" ng-click="editPrice(item)">Keisti</button>
              </td>
              <td>{{ (item.priceWithoutVatWithDiscount * (1 + (item.vatRate / 100)) * 1.2).toFixed(3) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-default" ng-click="closeModal()">Uždaryti</button>
      </div>
      `,
      scopeProperties: {
        data: controller.data,
        calculateMarkup: this.calculateMarkup,
        editPrice: this.editPrice.bind(this)
      },
      size: 'lg',
      backdrop: 'static'
    })
  }

  addButton(text: string, callback: () => void): boolean {
    const navbarShortcuts = document.querySelector('.breadcrumbs')
    if (navbarShortcuts != null) {
      const button = document.createElement('button')
      button.textContent = text
      button.className = 'btn btn-sm'
      button.addEventListener('click', callback)
      navbarShortcuts.appendChild(button)
    }
    return navbarShortcuts != null
  }

  //TODO: refactor this function to use the Request class
  async editPrice(item: { itemPriceWithVat: number, itemId: number }): Promise<void> {
    const prompt = window.prompt('Įveskite naują kainą', item.itemPriceWithVat?.toString() ?? '')
    if (prompt == null) {
      return
    }
    const newPrice = parseFloat(prompt.replace(',', '.'))
    if (newPrice <= 0) {
      this.notification.error('Neteisinga kaina')
      return
    } else {
      item.itemPriceWithVat = newPrice
      let priceWithoutVat = newPrice / 1.21
      priceWithoutVat = Math.round((priceWithoutVat + Number.EPSILON) * 10000) / 10000

      const req = new Request(this.notification)
      const data = {
        isActive: true,
        priceWithVat: newPrice,
        priceWithoutVat: priceWithoutVat
      }
      void req.saveItem(item.itemId.toString(), data)
    }
  }
// B1 system does not have reposting of stock ledger, so that means if even a credit note is received, we need to delete sales first 
  async deleteSales() {
    const itemBarcode = window.prompt('Įveskite prekės barkodą, kurio pardavimo prekes norite ištrinti', '')
    if (itemBarcode == null || itemBarcode.trim() === '') {
      this.notification.error('Neteisingas prekės kodas')
      return
    }
    // check if it is a sales view

    if (window.location.pathname !== '/My-Accounting/warehouse/sales' && window.location.pathname !== '/lt/My-Accounting/warehouse/sales') {
      this.notification.error("Įvyko klaida: ši funkcija veikia tik pardavimų sąrašo peržiūros lange")
      return
    }
    // get ids of the sales
    const salesIds = angular.element(this.getDataRows()).controller().data.filter(a => a._select).map(a => a.id)

    // first search for the sale items

    const req = new Request(this.notification)
    if (salesIds.length === 0) {
      this.notification.error('Pasirinkite pardavimus')
      return
    }
    for (const saleId of salesIds) {
      const saleItems = await req.fetchData('POST', '/warehouse/sale-items/search', {
        filters: {
          rules: {
            itemBarcode: { field: 'itemBarcode', op: 'eq', data: itemBarcode },
            saleId: { field: 'saleId', op: 'eq', data: saleId }
          }
        },
        page: 1,
        pageSize: 500,
        sort: { position: 'asc' },
        asString: `[Pardavimas:${saleId}]`
      })
      await new Promise(r => setTimeout(r, Math.random() * 500 + 500))
      if (saleItems.records === 0) {
        this.notification.error(`Nepavyko rasti pardavimo prekių su ID ${saleId} ir prekės kodu ${itemBarcode}`)
        continue
      }


      const response = await req.fetchData('POST', '/warehouse/sale-items/delete', { ids: saleItems.data.map((saleItem: { id: number }) => saleItem.id) })
      if (response.success === false) {
        this.notification.error(`Nepavyko ištrinti pardavimo prekių su ID ${saleItems.data.map((saleItem: { id: number }) => saleItem.id).join(', ')}`)
        continue
      }
      this.notification.success(`Sėkmingai ištrintos pardavimo prekės su ID ${saleItems.data.map((saleItem: { id: number }) => saleItem.id).join(', ')}`)
      await new Promise(r => setTimeout(r, Math.random() * 500 + 800))
    }

  }

  private addStyles(): void {
    const styles = document.createElement('style') as HTMLStyleElement
    styles.innerHTML = adminCSS
    document.head.appendChild(styles)
  }

}

window.addEventListener('load', () => {
  void new AdminExtraFunctionality()
})
