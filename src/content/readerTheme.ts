// Static guides work with scripts off. Apply a saved preference before
// first paint and keep it independent of the playing board's palette.
// The only storage here is a local light/dark choice, removed on reset.
export const READER_SCRIPT = `<script data-reader>
      (function () {
        var key = 'sudokui-reader-theme', root = document.documentElement;
        var device = matchMedia('(prefers-color-scheme: light)');
        var mode = 'system', control;
        function apply(value) {
          mode = value === 'light' || value === 'dark' ? value : 'system';
          var light = mode === 'system' ? device.matches : mode === 'light';
          root.dataset.reader = light ? 'light' : 'dark';
          document.querySelector('meta[name="theme-color"]').media = light ? 'all' : 'not all';
          if (control) control.value = mode;
        }
        function read() {
          try { apply(localStorage.getItem(key)); } catch (_) { apply(mode); }
        }
        read();
        document.addEventListener('DOMContentLoaded', function () {
          control = document.getElementById('reader-theme');
          control.value = mode;
          control.addEventListener('change', function () {
            apply(control.value);
            try {
              if (mode === 'system') localStorage.removeItem(key);
              else localStorage.setItem(key, mode);
            } catch (_) {}
          });
        });
        device.addListener(function () { if (mode === 'system') apply(mode); });
        window.addEventListener('storage', function (e) { if (!e.key || e.key === key) read(); });
        window.addEventListener('pageshow', function (e) { if (e.persisted) read(); });
      }());
    </script>`;

// Use a real select for keyboard, touch and screen reader interaction.
// Neither the script nor these illustrations make an external request.
export const readerControl = (word: (key: string) => string) => `<label class="reader">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path class="moon" d="M21 14A9.3 9.3 0 0 1 10 3a9.1 9.1 0 1 0 11 11Z"/>
          <g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g>
        </svg>
        <select id="reader-theme" aria-label="${word('Theme')}">
          <option value="system">${word('Match device')}</option>
          <option value="light">${word('Daylight')}</option>
          <option value="dark">${word('Dark')}</option>
        </select>
      </label>`;

// WebKit includes the transparent option text in the page width. Clip it at the
// label so the focus outline on the label itself remains visible.
export const READER_STYLE = `
.reader{position:relative;width:44px;height:44px;overflow:clip;place-items:center;display:none;color:var(--muted);border-radius:9px}
[data-reader] .reader{display:grid}
.reader:focus-within{outline:2px solid var(--accent)}
.reader:hover{color:var(--text);background:var(--panel)}
.reader select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px}
.reader svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
[data-reader=light] .moon,[data-reader=dark] .sun{display:none}
`;
