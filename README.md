# 🏗️ WarehousePro - Warehouse Management System

WarehousePro is a frontend-only warehouse management system built as part of my web development internship. It helps track inventory, manage stock levels, handle incoming and outgoing shipments, organise warehouse locations and generate inventory reports.

**Live demo:** https://sira-9.github.io/warehousepro/

## Technologies Used

- HTML5 for structure
- CSS3 for styling and responsive design
- JavaScript for all functionality
- localStorage to save data in the browser (no database needed)
- Font Awesome icons
## Demo Video

[![Watch the demo on YouTube](https://img.youtube.com/vi/YOUR_VIDEO_ID/maxresdefault.jpg)](https://www.youtube.com/watch?v=YOUR_VIDEO_ID)

▶️ [Watch the full demo on YouTube]https://youtu.be/mIWbOsUtIWs

## Screenshots

| Login | Dashboard |
|---|---|
| ![Login](screenshots/login.png) | ![Dashboard](screenshots/dashboard.png) |

| Products | Stock |
|---|---|
| ![Products](screenshots/products.png) | ![Stock](screenshots/stock.png) |

| Incoming Shipments | Outgoing Shipments |
|---|---|
| ![Incoming](screenshots/incoming.png) | ![Outgoing](screenshots/outgoing.png) |

| Locations | Reports |
|---|---|
| ![Locations](screenshots/locations.png) | ![Reports](screenshots/reports.png) |

| Dark Mode | Mobile View |
|---|---|
| ![Dark mode](screenshots/dark.png) | ![Mobile](screenshots/mobile.png) |

## Features

### Core features
- **Login / Register:** simulated authentication
- **Dashboard:** inventory overview, stock alerts, open shipments and warehouse capacity
- **Product Management:** add, edit and delete products (SKU, name, category, price, stock, location)
- **Stock Management:** stock levels, low stock alerts and stock adjustments
- **Incoming Shipments:** purchase orders move from Ordered, to Received, to Put away
- **Outgoing Shipments:** sales orders move from Picking, to Packed, to Shipped
- **Warehouse Locations:** zones, aisles, bins and capacity
- **Inventory Reports:** stock report, valuation report and movement history

### Bonus features
- Stock movement history
- Inventory valuation
- Order fulfillment tracking
- Export reports to CSV and print to PDF
- Dark mode toggle

## Stock Statuses

| Status | Meaning |
|---|---|
| In Stock | Sufficient stock available |
| Low Stock | At or below the reorder level |
| Out of Stock | Currently unavailable |
| On Order | Low stock, with a purchase order on the way |

## How to Run

1. Download or clone this repository.
2. Keep `index.html`, `style.css` and `script.js` in the same folder.
3. Open `index.html` in your browser (or use the Live Server extension in VS Code).

**Demo login:** `admin@warehouse.com` / `admin123`

You can also register a new account on the sign-in page.

## Project Structure

```
warehousepro/
├── index.html   # page structure
├── style.css    # styling and responsive layout
└── script.js    # data, logic and page rendering
```

## Design

- Colours: purple `#8B5CF6`, white `#FFFFFF`, light purple `#EDE7FF`
- Sidebar with icons and a top navigation bar
- Responsive layout for phones, tablets and desktops

## Notes

- All data is stored in JavaScript arrays and saved in your browser's localStorage, so it stays on your device.
- To reset the sample data, clear the site's localStorage in your browser.

## Future Improvements

- Backend and database
- Barcode scanning
- Bin and rack optimization
- User roles and permissions

## Author

Sindu(Sira-9)
