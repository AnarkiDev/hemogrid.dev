# Hemogrid

Drag, resize and reorder chart panels in the browser. Hemogrid includes the Blood layout solver compiled to WebAssembly. Keep your chart library and data sources.

Install from the [developer guide](https://hemogrid.dev/docs.html). Use a browser bundler that supports CSS imports.

```html
<div id="dashboard" class="grid-stack">
  <div class="grid-stack-item" gs-id="sales" gs-w="6" gs-h="4">
    <div class="grid-stack-item-content">
      <h3>Sales</h3>
      <div id="sales-chart"></div>
    </div>
  </div>
</div>
```

```js
import { GridStack } from 'hemogrid';
import 'hemogrid/gridstack.css';

const grid = GridStack.init({
  cellHeight: 80,
  handle: 'h3',
  animate: 'gesture',
  columnOpts: { breakpoints: [{ w: 640, c: 1 }] }
}, '#dashboard');
```

Use one direct child per chart with a unique, stable gs-id. Mount your chart inside its own container after the DOM is ready. Set its height to fit the panel and use a ResizeObserver if your chart library needs explicit resizing. The heading acts as a drag handle so chart controls stay interactive.

Use grid.save(false) for layout data without chart content. Restore with grid.load(layout, false) after mounting the same widgets. Disconnect observers, dispose chart instances and call grid.destroy(false) on unmount.
