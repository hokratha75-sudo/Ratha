/**
 * InvoicePrinter.ts
 * 
 * A specialized service for printing invoices/receipts.
 * Mimics the logic of Java's Printable interface and Graphics2D 
 * using modern Web Printing APIs.
 */

export interface InvoiceData {
  items: Array<{
    name: string;
    quantity: number;
    price: number;
  }>;
  subtotal: number;
  tax: number;
  total: number;
  cashierName: string;
  receiptId: string;
}

export class InvoicePrinter {
  private static SUPERMARKET_NAME = "MARKETMASTER PRO";
  private static ADDRESS = "123 Enterprise Way, Tech City";

  /**
   * Mimics Java's PrinterJob.printDialog().
   * Opens a preview window and triggers the native OS print dialog.
   * Returns true if the user proceeds (simulated by the dialog opening).
   */
  public static showPrintDialog(data: InvoiceData): boolean {
    try {
      this.print(data);
      return true;
    } catch (error) {
      console.error("PrinterException: Failed to initialize print job", error);
      return false;
    }
  }

  /**
   * Triggers the standard OS Print Dialog with a formatted receipt.
   * This handles the "Preview Feature" requirement.
   */
  public static print(data: InvoiceData): void {
    const printWindow = window.open('', '_blank', 'width=400,height=600');
    if (!printWindow) {
      alert("Please allow popups to print receipts.");
      return;
    }

    const date = new Date().toLocaleString();
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Receipt #${data.receiptId}</title>
          <style>
            body { 
              font-family: 'Courier New', Courier, monospace; 
              padding: 20px; 
              width: 300px; 
              font-size: 12px;
              color: #000;
              margin: 0 auto;
            }
            .header { text-align: center; margin-bottom: 10px; }
            .header h1 { margin: 0; font-size: 16px; font-weight: bold; }
            .header p { margin: 2px 0; font-size: 10px; }
            
            .line { border-top: 1px dashed #000; margin: 10px 0; }
            
            table { width: 100%; border-collapse: collapse; }
            th { text-align: left; border-bottom: 1px solid #000; padding: 5px 0; font-weight: bold; }
            td { padding: 5px 0; vertical-align: top; }
            
            .text-right { text-align: right; }
            .totals { margin-top: 10px; }
            .totals-row { display: flex; justify-content: space-between; margin: 2px 0; }
            .grand-total { font-weight: bold; font-size: 14px; border-top: 1px solid #000; padding-top: 5px; margin-top: 5px; }
            
            .footer { text-align: center; margin-top: 20px; font-size: 10px; }
            
            .no-print { 
              margin-top: 20px; 
              padding: 10px; 
              background: #000; 
              color: #fff; 
              border: none; 
              width: 100%; 
              cursor: pointer;
              font-weight: bold;
              border-radius: 4px;
            }

            @media print {
              .no-print { display: none; }
              body { width: 100%; padding: 0; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${this.SUPERMARKET_NAME}</h1>
            <p>${this.ADDRESS}</p>
            <p>Date: ${date}</p>
            <p>Receipt: #${data.receiptId}</p>
            <p>Cashier: ${data.cashierName}</p>
          </div>
          
          <div class="line"></div>
          
          <table>
            <thead>
              <tr>
                <th>Item Name</th>
                <th class="text-right">Qty</th>
                <th class="text-right">Price</th>
              </tr>
            </thead>
            <tbody>
              ${data.items.map(item => `
                <tr>
                  <td>${item.name}</td>
                  <td class="text-right">${item.quantity}</td>
                  <td class="text-right">${(item.price || 0).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          
          <div class="line"></div>
          
          <div class="totals">
            <div class="totals-row">
              <span>Subtotal:</span>
              <span>$${(data.subtotal || 0).toFixed(2)}</span>
            </div>
            <div class="totals-row">
              <span>VAT (10%):</span>
              <span>$${(data.tax || 0).toFixed(2)}</span>
            </div>
            <div class="totals-row grand-total">
              <span>TOTAL:</span>
              <span>$${(data.total || 0).toFixed(2)}</span>
            </div>
          </div>
          
          <div class="footer">
            <p>THANK YOU FOR SHOPPING WITH US!</p>
            <p>Please keep this receipt for your records.</p>
          </div>

          <button class="no-print" onclick="window.print()">Print Receipt</button>

          <script>
            // Small delay to ensure styles and DOM are ready
            setTimeout(function() {
              window.print();
            }, 500);
          </script>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  }
}
