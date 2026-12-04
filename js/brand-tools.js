(() => {
  const dialog = document.querySelector('#brand-tools');
  const panel = document.querySelector('#brand-tool-panel');
  const status = document.querySelector('#brand-tool-status');
  const tabs = [...dialog.querySelectorAll('[data-tool]')];
  const logos = Object.values(LOGO_CARDS).map(makeLogo => makeLogo());
  const colours = [
    ['Royal Purple', '#381F68'], ['Prosperity Orange', '#F58113'],
    ['Midnight Dark', '#242127'], ['Sweet Cream', '#F7F5F0']
  ];
  let photoUrl = '';

  function luminance(hex) {
    return [1, 3, 5].reduce((total, offset, index) => {
      const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
      const linear = channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
      return total + linear * [.2126, .7152, .0722][index];
    }, 0);
  }

  function releasePhoto() {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = '';
  }

  function logoPreview() {
    panel.innerHTML = `
      <div class="tool-layout">
        <div class="tool-sidebar">
          <label>Logo<select id="tool-logo-choice"></select></label>
          <label>Background<select id="tool-background"><option>Light</option><option>Dark</option><option>Photo</option></select></label>
          <label id="tool-photo-label" hidden>Choose a photo<input type="file" accept="image/*" id="tool-photo"></label>
          <div class="tool-field-pair">
            <label>Logo width<input type="number" id="tool-check-width" min="0.01" step="any" value="240" required></label>
            <label>Application<select id="tool-check-unit"><option value="px">Digital (px)</option><option value="mm">Print (mm)</option></select></label>
          </div>
          <label>Width slider <output class="tool-range-value" id="tool-logo-width" for="tool-logo-size"></output>
            <input type="range" id="tool-logo-size" min="32" max="320" value="240">
          </label>
          <details class="tool-advanced">
            <summary>Slider limits</summary>
            <div class="tool-field-pair">
              <label>Minimum (px)<input type="number" id="tool-logo-min" min="1" max="1200" value="32" required></label>
              <label>Maximum (px)<input type="number" id="tool-logo-max" min="1" max="1200" value="320" required></label>
            </div>
            <p id="tool-size-error" class="tool-size-error" role="status"></p>
          </details>
        </div>
        <div class="tool-workspace">
          <div class="tool-logo tool-preview"><img alt=""></div>
          <div class="tool-preview-footer">
            <p class="tool-logo-description"></p>
            <output class="tool-result" id="tool-width-result" for="tool-check-width tool-check-unit"></output>
            <a class="tool-action tool-primary" id="tool-logo-download"></a>
          </div>
        </div>
      </div>`;
    const background = panel.querySelector('#tool-background');
    const choice = panel.querySelector('#tool-logo-choice');
    const photo = panel.querySelector('#tool-photo');
    const preview = panel.querySelector('.tool-preview');
    const image = preview.querySelector('img');
    const minimum = panel.querySelector('#tool-logo-min');
    const maximum = panel.querySelector('#tool-logo-max');
    const size = panel.querySelector('#tool-logo-size');
    const width = panel.querySelector('#tool-logo-width');
    const error = panel.querySelector('#tool-size-error');
    const download = panel.querySelector('#tool-logo-download');
    const checkWidth = panel.querySelector('#tool-check-width');
    const unit = panel.querySelector('#tool-check-unit');
    const widthResult = panel.querySelector('#tool-width-result');
    const pixelsPerMillimetre = 96 / 25.4;
    logos.forEach((logo, i) => choice.add(new Option(logo.label, i)));

    function checkSize() {
      if (!checkWidth.validity.valid) {
        widthResult.value = 'Enter a positive logo width.';
        widthResult.classList.add('tool-check-failed');
        setPreviewCopyAvailability(false);
        return;
      }
      const print = unit.value === 'mm';
      const entered = checkWidth.valueAsNumber;
      const pixels = entered * (print ? pixelsPerMillimetre : 1);
      const limit = print ? 25 : 100;
      const belowMinimum = choice.value === '0' && entered < limit;
      const result = belowMinimum ? 'Below' : 'Meets';
      const rule = choice.value === '0'
        ? result + ' the ' + limit + ' ' + unit.value + ' minimum for the main logo.'
        : 'The brand book illustrates the ' + limit + ' ' + unit.value + ' minimum for the primary logo. It shows no separate minimum for this variant.';
      image.style.width = Math.min(pixels, 1200) + 'px';
      widthResult.value = rule
        + (belowMinimum ? ' Copying from the preview is disabled at this width.' : '')
        + (print ? ' Print width is approximate on screen.' : '')
        + (pixels > 1200 ? ' The on-screen preview is capped at 1200 px.' : '');
      widthResult.classList.toggle('tool-check-failed', belowMinimum);
      setPreviewCopyAvailability(!belowMinimum);
    }

    function setPreviewCopyAvailability(available) {
      image.draggable = available;
      preview.classList.toggle('tool-preview-locked', !available);
      preview.oncontextmenu = available ? null : event => event.preventDefault();
      preview.oncopy = available ? null : event => event.preventDefault();
    }

    function showWidth() {
      width.value = size.value + ' px';
      checkWidth.value = unit.value === 'mm' ? String(size.valueAsNumber / pixelsPerMillimetre) : size.value;
      checkSize();
    }

    function updateLimits() {
      if (!minimum.validity.valid || !maximum.validity.valid || minimum.valueAsNumber > maximum.valueAsNumber) {
        error.textContent = 'Enter widths from 1 to 1200 px. The maximum must be at least the minimum.';
        return;
      }
      const current = size.valueAsNumber;
      size.min = minimum.value;
      size.max = maximum.value;
      size.value = Math.max(minimum.valueAsNumber, Math.min(maximum.valueAsNumber, current));
      error.textContent = '';
      showWidth();
    }

    function updatePreview() {
      const logo = logos[choice.value];
      const photoMode = background.value === 'Photo';
      photo.closest('label').hidden = !photoMode;
      preview.style.backgroundColor = background.value === 'Light' ? '#fff' : '#29232c';
      preview.style.backgroundImage = photoMode && photoUrl ? 'url("' + photoUrl + '")' : 'none';
      image.src = logo.src;
      image.alt = logo.label;
      panel.querySelector('.tool-logo-description').textContent = logo.desc + (photoMode && !photoUrl ? ' Choose a photo to preview it here.' : '');
      download.href = logo.download.href;
      download.download = logo.download.filename;
      const format = logo.download.filename.split('.').pop().toUpperCase();
      download.textContent = 'Download ' + format;
      download.setAttribute('aria-label', 'Download original ' + logo.label.toLowerCase() + ' as ' + format);
      checkSize();
    }

    background.onchange = () => {
      choice.value = background.value === 'Light' ? '0' : '2';
      updatePreview();
    };
    choice.onchange = updatePreview;
    photo.onchange = () => {
      releasePhoto();
      if (photo.files[0]) photoUrl = URL.createObjectURL(photo.files[0]);
      updatePreview();
    };
    minimum.oninput = maximum.oninput = updateLimits;
    size.oninput = showWidth;
    checkWidth.oninput = checkSize;
    unit.onchange = () => {
      const factor = unit.value === 'mm' ? 1 / pixelsPerMillimetre : pixelsPerMillimetre;
      if (checkWidth.validity.valid) checkWidth.value = String(Number((checkWidth.valueAsNumber * factor).toPrecision(14)));
      checkSize();
    };
    showWidth();
    updatePreview();
  }

  function typePreview() {
    panel.innerHTML = `
      <div class="tool-layout">
        <div class="tool-sidebar">
          <label>Your text<textarea id="tool-type-text" rows="3">Everything, On Brand</textarea></label>
          <label>Font<select id="tool-type-font"><option>Playfair Display</option><option>IBM Plex Sans</option></select></label>
          <div class="tool-field-pair">
            <label>Size (px)<input type="number" id="tool-type-size" min="10" max="120" value="36" required></label>
            <label>Style<select id="tool-type-style"><option value="normal">Regular</option><option value="italic">Italic</option></select></label>
          </div>
          <div class="tool-field-pair">
            <label>Text colour<select id="tool-type-colour"></select></label>
            <label>Background<select id="tool-type-background"></select></label>
          </div>
          <label>Preview width<select id="tool-type-width"><option value="wide">Full width</option><option value="phone">Phone · 360 px</option></select></label>
        </div>
        <div class="tool-workspace">
          <div class="tool-type-canvas"><div class="tool-type-preview"></div></div>
          <div class="tool-preview-footer">
            <p class="tool-result" id="tool-type-contrast" role="status"></p>
            <button type="button" id="tool-copy-text" class="tool-primary">Copy formatted text</button>
            <p>Paste into a rich-text editor with the selected font installed.</p>
          </div>
        </div>
      </div>`;
    const font = panel.querySelector('#tool-type-font');
    const size = panel.querySelector('#tool-type-size');
    const style = panel.querySelector('#tool-type-style');
    const previewWidth = panel.querySelector('#tool-type-width');
    const colour = panel.querySelector('#tool-type-colour');
    const background = panel.querySelector('#tool-type-background');
    const contrast = panel.querySelector('#tool-type-contrast');
    const input = panel.querySelector('#tool-type-text');
    const sample = panel.querySelector('.tool-type-preview');
    const copy = panel.querySelector('#tool-copy-text');
    colours.forEach(([name, hex]) => {
      colour.add(new Option(name, hex));
      background.add(new Option(name, hex));
    });
    background.value = '#FFFFFF';

    function update() {
      const value = size.validity.valid ? size.valueAsNumber : 36;
      sample.style.fontFamily = font.value;
      sample.style.fontSize = value + 'px';
      sample.style.fontStyle = style.value;
      sample.style.color = colour.value;
      sample.style.backgroundColor = background.value;
      sample.classList.toggle('tool-phone-width', previewWidth.value === 'phone');
      sample.textContent = input.value;
      const values = [luminance(colour.value), luminance(background.value)].sort((a, b) => b - a);
      const ratio = (values[0] + .05) / (values[1] + .05);
      const threshold = value >= 24 ? 3 : 4.5;
      const belowMinimum = ratio < threshold;
      copy.disabled = belowMinimum || !size.validity.valid || !input.value.trim();
      sample.classList.toggle('tool-preview-locked', belowMinimum);
      contrast.classList.toggle('tool-check-failed', belowMinimum);
      const shown = (Math.floor(ratio * 100) / 100).toFixed(2);
      contrast.textContent = shown + ':1 · ' + (belowMinimum ? 'Below' : 'Meets')
        + ' WCAG AA contrast for ' + (value >= 24 ? 'large' : 'regular-sized') + ' text (' + threshold + ':1).'
        + (belowMinimum ? ' Change the colours or size to enable formatted copy.' : '');
    }

    [font, size, style, previewWidth, colour, background, input].forEach(field => field.addEventListener('input', update));
    sample.oncopy = event => {
      if (sample.classList.contains('tool-preview-locked')) event.preventDefault();
    };
    copy.onclick = async () => {
      const text = input.value;
      const formatted = document.createElement('div');
      formatted.style.fontFamily = sample.style.fontFamily;
      formatted.style.fontSize = sample.style.fontSize;
      formatted.style.fontStyle = sample.style.fontStyle;
      formatted.style.color = sample.style.color;
      formatted.style.backgroundColor = sample.style.backgroundColor;
      text.split('\n').forEach((line, i) => {
        if (i) formatted.append(document.createElement('br'));
        formatted.append(line);
      });
      try {
        await navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([formatted.outerHTML], { type: 'text/html' }),
          'text/plain': new Blob([text], { type: 'text/plain' })
        })]);
        status.textContent = 'Formatted text copied.';
      } catch {
        input.select();
        status.textContent = 'Formatted copy is unavailable in this preview. Press Ctrl+C to copy the selected text.';
      }
    };
    update();
  }

  function showTool(name) {
    releasePhoto();
    status.textContent = '';
    tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.tool === name)));
    if (name === 'type') typePreview();
    else logoPreview();
  }

  document.querySelector('#content').addEventListener('click', event => {
    const launcher = event.target.closest('[data-open-brand-tool]');
    if (!launcher) return;
    showTool(launcher.dataset.openBrandTool);
    dialog.showModal();
  });
  tabs.forEach(tab => { tab.onclick = () => showTool(tab.dataset.tool); });
  dialog.addEventListener('close', releasePhoto);

  function followSectionLink() {
    if (S.mode !== 'bookshelf') return;
    const [bookId, sectionId] = location.hash.slice(1).split('/');
    const selected = BOOKS.find(book => book.id === bookId);
    if (selected?.secs.some(section => section.id === sectionId)) openBook(bookId, sectionId);
  }
  addEventListener('hashchange', followSectionLink);
  followSectionLink();
})();
