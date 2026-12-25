'use strict';

const NUMBER = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
const SVG = 'http://www.w3.org/2000/svg';
const byId = (id) => document.getElementById(id);

/** Reads "m/z:intensity" pairs separated by spaces, or "m/z intensity" pairs separated by newlines or semicolons. */
function parseSpectrum(text) {
    const pairs = text.includes(':')
        ? text.replace(/\s*:\s*/g, ':').split(/[\s,;]+/).filter(Boolean).map((pair) => pair.split(':'))
        : text.split(/[\n;]+/).map((line) => line.trim()).filter(Boolean).map((line) => line.split(/[\s,]+/));
    pairs.forEach((pair, index) => {
        if (pair.length !== 2 || !pair.every((value) => NUMBER.test(value) && Number.isFinite(Number(value)))) {
            throw new Error(`Peak ${index + 1} is not an m/z and an intensity: “${pair.join(' ').slice(0, 40)}”`);
        }
    });
    const ions = pairs.map(([mass, intensity]) => ({mass: Number(mass), intensity: Number(intensity)}));
    if (ions.length > 0 && !ions.some((ion) => ion.intensity > 0)) {
        throw new Error('At least one intensity must be above zero.');
    }
    return ions;
}

function svg(name, attributes, text) {
    const element = document.createElementNS(SVG, name);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    if (text) element.textContent = text;
    return element;
}

function drawSpectrum(plot, ions) {
    const width = plot.clientWidth, height = plot.clientHeight, top = 28;
    const masses = ions.map((ion) => ion.mass);
    const low = masses.reduce((a, b) => Math.min(a, b), Infinity);
    const high = masses.reduce((a, b) => Math.max(a, b), -Infinity);
    const highest = ions.reduce((a, ion) => Math.max(a, ion.intensity), 0);
    const inset = Math.max(48, width * 0.14);
    const x = (mass) => high === low ? width / 2 : inset + (mass - low) / (high - low) * (width - 2 * inset);
    const y = (intensity) => height - intensity / highest * (height - top);

    const image = svg('svg', {viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true'});
    const path = ions.map((ion) => `M${x(ion.mass).toFixed(1)} ${height}V${y(ion.intensity).toFixed(1)}`).join('');
    image.append(svg('path', {d: path, class: ions.length > 60 ? 'peaks many' : 'peaks'}));
    image.append(svg('path', {d: `M0 ${height - 0.5}H${width}`, class: 'axis'}));

    const labelled = [];
    for (const ion of [...ions].sort((a, b) => b.intensity - a.intensity).slice(0, 30)) {
        const at = x(ion.mass);
        if (labelled.length < 6 && labelled.every((other) => Math.abs(other - at) > 90)) {
            labelled.push(at);
            image.append(svg('text', {x: at, y: y(ion.intensity) - 9}, String(ion.mass)));
        }
    }
    plot.replaceChildren(image);
    plot.setAttribute('aria-label', `Plot of the spectrum: ${ions.length} ${ions.length === 1 ? 'peak' : 'peaks'}, m/z ${low} to ${high}`);
}

function start() {
    const data = byId('data'), plot = byId('plot'), response = byId('response'), message = byId('message');
    const expected = byId('expected'), comparison = byId('comparison'), copy = document.querySelector('.answer .copy');
    let ions = [], splash = '', timer, request;

    function showSplash(value) {
        splash = value;
        copy.hidden = !value;
        response.replaceChildren(...value.split('-').flatMap((block, index) => {
            const part = document.createElement('span');
            part.textContent = block;
            return index === 0 ? [part] : ['-', part];
        }));
        compare();
    }

    function compare() {
        const wanted = expected.value.trim();
        const parts = response.querySelectorAll('span');
        const blocks = wanted.split('-');
        parts.forEach((part) => part.classList.remove('differs'));
        if (!wanted || !splash) {
            comparison.textContent = '';
        } else if (!/^splash\d[0-9a-z]-[0-9a-z]{4}-[0-9a-z]{10}-[0-9a-f]{20}$/.test(wanted)) {
            comparison.textContent = 'That is not a complete SPLASH.';
        } else if (wanted === splash) {
            comparison.textContent = 'Identical.';
        } else {
            const names = ['type and version', 'prefilter', 'similarity', 'hash'];
            const different = names.filter((name, index) => blocks[index] !== parts[index].textContent);
            parts.forEach((part, index) => part.classList.toggle('differs', blocks[index] !== part.textContent));
            comparison.textContent = `Different ${different.join(', ')}.`;
        }
    }

    function showProblem(text) {
        showSplash('');
        plot.classList.add('stale');
        message.textContent = text;
    }

    async function update() {
        request = new AbortController();
        data.removeAttribute('aria-invalid');
        try {
            ions = parseSpectrum(data.value);
        } catch (error) {
            data.setAttribute('aria-invalid', 'true');
            showProblem(error.message);
            return;
        }
        if (ions.length === 0) {
            showProblem('Paste a spectrum to get its SPLASH.');
            return;
        }
        plot.classList.remove('stale');
        message.textContent = '';
        drawSpectrum(plot, ions);
        const {signal} = request;
        try {
            const reply = await fetch('splash/it', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ions, type: 'MS'}),
                signal
            });
            const value = await reply.text();
            if (signal.aborted) return;
            if (!reply.ok) {
                showProblem(`The server could not compute a SPLASH for this spectrum (status ${reply.status}).`);
                return;
            }
            message.textContent = '';
            showSplash(value);
        } catch (error) {
            if (!signal.aborted) showProblem('The server did not answer. Edit the spectrum to try again.');
        }
    }

    data.addEventListener('input', () => {
        byId('sample').hidden = true;
        // The SPLASH on screen belongs to the old spectrum, and so does any answer still on its way.
        if (request) request.abort();
        showSplash('');
        clearTimeout(timer);
        timer = setTimeout(update, 250);
    });
    expected.addEventListener('input', compare);

    let drawnWidth = plot.clientWidth;
    new ResizeObserver(() => {
        if (plot.clientWidth !== drawnWidth && ions.length > 0) {
            drawnWidth = plot.clientWidth;
            drawSpectrum(plot, ions);
        }
    }).observe(plot);

    document.querySelectorAll('.copy').forEach((button) => button.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(document.querySelector(button.dataset.copy).textContent.trim());
            button.textContent = 'Copied';
        } catch (error) {
            button.textContent = 'Copying is blocked';
        }
        setTimeout(() => { button.textContent = 'Copy'; }, 1600);
    }));

    update();
}

start();
