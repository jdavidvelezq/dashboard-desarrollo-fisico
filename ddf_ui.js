/**
 * ddf_ui.js — Ajustes de interfaz del Dashboard Dirección de Desarrollo Físico (Fase 1 del rediseño).
 * Se carga DESPUÉS de script.js y ddf_service.js. No modifica datos: solo cómo se muestran.
 *
 *  T1  Formato único colombiano (DDF_FMT) + normalizador de decimales en pantalla
 *  T2  Tarjeta "Ejecución Física" (los cambios de etiquetas están en index.html)
 *  T3  % de retraso: columna en el Directorio, tarjeta KPI y bloque en la ficha
 *  T4  Botones flotantes menos invasivos
 *  T5  Estabilización: cobertura sin "TODAS", % en ejecución calculado, sin tarjeta de director
 */
(function () {
    'use strict';

    // ======================================================================
    // T1 · Formato único
    // ======================================================================
    const SIN_DATO = 'Sin dato';
    const ESP = '\u202F'; // espacio fino que no se parte: "37,4 %" nunca queda en dos líneas
    const nf = (dec) => new Intl.NumberFormat('es-CO', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    const aNumero = (v) => {
        if (v === null || v === undefined || v === '') return null;
        if (typeof v === 'number') return isFinite(v) ? v : null;
        const n = window.parseNumClean ? window.parseNumClean(v) : Number(v);
        return (typeof n === 'number' && isFinite(n) && /\d/.test(String(v))) ? n : null;
    };

    const DDF_FMT = {
        SIN_DATO,
        num(v, dec = 0) { const n = aNumero(v); return n === null ? SIN_DATO : nf(dec).format(n); },
        pesos(v) { const n = aNumero(v); return n === null ? SIN_DATO : '$ ' + nf(0).format(Math.round(n)); },
        pesosCorto(v) {
            const n = aNumero(v);
            if (n === null) return SIN_DATO;
            const a = Math.abs(n);
            if (a >= 1e12) return '$ ' + nf(2).format(n / 1e12) + ' billones';
            if (a >= 1e6) return '$ ' + nf(0).format(Math.round(n / 1e6)) + ' M';
            return '$ ' + nf(0).format(Math.round(n));
        },
        // Recibe fracción (0,374 → 37,4 %)
        pct(v, dec = 1) { const n = aNumero(v); return n === null ? SIN_DATO : nf(dec).format(n * 100) + ESP + '%'; },
        // Recibe un valor que ya es porcentaje (37,4 → 37,4 %)
        pctDirecto(v, dec = 1) { const n = aNumero(v); return n === null ? SIN_DATO : nf(dec).format(n) + ESP + '%'; },
        km(v, dec = 1) { const n = aNumero(v); return n === null ? SIN_DATO : nf(dec).format(n) + ESP + 'km'; }
    };
    window.DDF_FMT = DDF_FMT;

    // Normalizador: en el texto visible convierte "37.4%" → "37,4 %" y "1388.05 km" → "1.388,05 km".
    // Solo toca números con 1 o 2 decimales escritos con punto (un número con 3 dígitos tras el punto
    // puede ser un separador de miles en formato colombiano y se deja igual).
    const RE_DEC = /(^|[^\d.,])(\d+)\.(\d{1,2})(?!\d)(\s?)(%|km\b)/g;
    const EXCLUIR = 'script,style,textarea,input,select,option,iframe,canvas,code,pre,[contenteditable="true"],[data-no-fmt]';

    function normalizarTexto(t) {
        if (!t || t.indexOf('.') === -1) return t;
        return t.replace(RE_DEC, (m, pre, ent, dec, esp, uni) => {
            const n = Number(ent + '.' + dec);
            if (!isFinite(n)) return m;
            return pre + nf(dec.length).format(n) + (uni === '%' ? ESP + '%' : ESP + 'km');
        });
    }

    function normalizarNodo(raiz) {
        if (!raiz) return;
        if (raiz.nodeType === 3) {
            const p = raiz.parentElement;
            if (!p || p.closest(EXCLUIR)) return;
            const nuevo = normalizarTexto(raiz.nodeValue);
            if (nuevo !== raiz.nodeValue) raiz.nodeValue = nuevo;
            return;
        }
        if (raiz.nodeType !== 1 || raiz.closest(EXCLUIR)) return;
        const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
        let n;
        const lista = [];
        while ((n = w.nextNode())) lista.push(n);
        lista.forEach(normalizarNodo);
    }

    // Tarjetas de dinero: valor abreviado y la cifra completa al pasar el mouse
    const TARJETAS_DINERO = ['kpi-inversion', 'kpi-desembolsado', 'kpi-autorizado', 'kpi-mun-aporte',
        'kpi-prom-depto-km', 'kpi-prom-muni-km', 'kpi-prom-total-km', 'kpi-estab-inversion'];

    function abreviarTarjeta(el) {
        if (!el || el.dataset.ddfCorto === el.textContent) return;
        const txt = el.textContent.trim();
        if (!/^\$\s?[\d.]+$/.test(txt)) return; // solo cifras completas "$ 1.234.567"
        const n = Number(txt.replace(/[^\d]/g, ''));
        if (!isFinite(n) || n < 1e6) return;
        const corto = DDF_FMT.pesosCorto(n);
        el.title = DDF_FMT.pesos(n);
        el.dataset.ddfCorto = corto;
        el.textContent = corto;
    }

    // ======================================================================
    // T3 · Retraso
    // ======================================================================
    const ESTILO_RETRASO = {
        al_dia: { bg: '#DCFCE7', fg: '#166534', txt: 'Al día' },
        leve: { bg: '#FEF3C7', fg: '#92400E', txt: 'Leve' },
        critico: { bg: '#FEE2E2', fg: '#991B1B', txt: 'Crítico' },
        no_aplica: { bg: '#F1F5F9', fg: '#64748B', txt: 'No aplica' },
        sin_dato: { bg: '#F1F5F9', fg: '#94A3B8', txt: SIN_DATO }
    };
    const esc = (s) => String(s === null || s === undefined ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const normId = (s) => String(s || '').trim().toUpperCase();

    function textoRetraso(row) {
        const e = row['RETRASO_ESTADO'];
        if (e === 'al_dia' || e === 'leve' || e === 'critico') {
            const v = row['RETRASO_CALC'] * 100;
            return (v > 0 ? '+' : v < 0 ? '−' : '') + nf(1).format(Math.abs(v)) + ESP + '%';
        }
        return (ESTILO_RETRASO[e] || ESTILO_RETRASO.sin_dato).txt;
    }

    function chipRetraso(row) {
        const e = row['RETRASO_ESTADO'] || 'sin_dato';
        const s = ESTILO_RETRASO[e] || ESTILO_RETRASO.sin_dato;
        const prog = row['PROGRAMADA_CALC'];
        let titulo = s.txt;
        if (e === 'al_dia' || e === 'leve' || e === 'critico') {
            titulo = `${s.txt} · Programada al ${window.DDF_FECHA_CORTE}: ${DDF_FMT.pct(prog)}`;
        } else if (row['RETRASO_MOTIVO']) {
            titulo = row['RETRASO_MOTIVO'];
        }
        const alerta = row['FECHAS_A_REVISAR']
            ? ' <i class="fa-solid fa-triangle-exclamation" style="color:#D97706" title="Revisar fechas en el Sheet"></i>' : '';
        return `<span title="${esc(titulo)}" style="display:inline-block;white-space:nowrap;font-size:11px;font-weight:800;padding:3px 8px;border-radius:999px;background:${s.bg};color:${s.fg};font-variant-numeric:tabular-nums;">${esc(textoRetraso(row))}</span>${alerta}`;
    }

    function indicePorContrato() {
        const idx = {};
        (window.rawData || []).forEach(r => { idx[normId(r['CONVENIO'])] = r; });
        return idx;
    }

    function agregarColumnaRetraso() {
        const tbody = document.getElementById('table-body');
        if (!tbody) return;
        const tabla = tbody.closest('table');
        const filaTh = tabla && tabla.querySelector('thead tr');
        if (filaTh && !filaTh.querySelector('[data-ddf-retraso]')) {
            const ths = Array.from(filaTh.children);
            const thFis = ths.find(th => /avance\s+f[ií]sico/i.test(th.textContent));
            if (thFis) {
                const th = document.createElement('th');
                th.className = 'px-5 py-4';
                th.setAttribute('data-ddf-retraso', '1');
                th.setAttribute('style', 'background:#F8FAFC;border-bottom:1.5px solid #E2E8F0;width:120px;');
                th.title = `Ejecución física menos ejecución programada al ${window.DDF_FECHA_CORTE}. Solo contratos en ejecución.`;
                th.textContent = 'Retraso';
                thFis.insertAdjacentElement('afterend', th);
            }
        }
        const posFis = filaTh ? Array.from(filaTh.children).findIndex(th => th.hasAttribute('data-ddf-retraso')) - 1 : -1;
        if (posFis < 0) return;
        const idx = indicePorContrato();
        tbody.querySelectorAll('tr').forEach(tr => {
            if (tr.querySelector('[data-ddf-retraso]')) return;
            const tds = tr.children;
            if (tds.length === 1) { // fila "No se encontraron…"
                tds[0].colSpan = (tds[0].colSpan || 1) + 1;
                return;
            }
            const m = (tr.getAttribute('onclick') || '').match(/showSummaryCard\('([^']*)'\)/);
            const row = m ? idx[normId(m[1])] : null;
            const td = document.createElement('td');
            td.className = 'px-5 py-4';
            td.setAttribute('data-ddf-retraso', '1');
            td.innerHTML = row ? chipRetraso(row) : `<span style="color:#94A3B8;font-size:11px">${SIN_DATO}</span>`;
            if (tds[posFis]) tds[posFis].insertAdjacentElement('afterend', td);
        });
    }

    const _renderTable = window.renderTable;
    if (typeof _renderTable === 'function') {
        window.renderTable = function () {
            const out = _renderTable.apply(this, arguments);
            try { agregarColumnaRetraso(); } catch (e) { console.warn('[DDF UI] Columna de retraso:', e); }
            return out;
        };
    }

    // Tarjeta KPI "Retraso crítico"
    function asegurarTarjetaRetraso() {
        const ref = document.getElementById('kpi-total');
        const grid = ref && ref.closest('.grid');
        if (!grid) return null;
        let card = document.getElementById('ddf-kpi-retraso-card');
        if (!card) {
            grid.classList.remove('lg:grid-cols-5');
            grid.classList.add('lg:grid-cols-6');
            card = document.createElement('div');
            card.id = 'ddf-kpi-retraso-card';
            card.className = 'kpi-card';
            card.title = `Contratos en ejecución cuya ejecución física va más de 10 puntos por debajo de la programada al ${window.DDF_FECHA_CORTE}`;
            card.innerHTML = `
                <div class="flex items-center justify-between mb-1.5">
                    <div class="kpi-icon" style="background:rgba(185,28,28,0.08);color:#B91C1C;"><i class="fa-solid fa-clock"></i></div>
                    <span class="kpi-trend" style="color:#B91C1C;"><i class="fa-solid fa-triangle-exclamation"></i> Crítico</span>
                </div>
                <span class="kpi-label">Retraso crítico</span>
                <h3 class="kpi-value" id="ddf-kpi-retraso">0</h3>
                <span id="ddf-kpi-retraso-sub" style="font-size:10px;color:#94A3B8;font-weight:600;"></span>`;
            grid.appendChild(card);
        }
        return card;
    }

    function actualizarTarjetaRetraso() {
        if (!asegurarTarjetaRetraso()) return;
        const datos = (typeof filteredData !== 'undefined' && Array.isArray(filteredData)) ? filteredData : (window.filteredData || []);
        const enEjec = datos.filter(r => String(r['ESTADO'] || '').toUpperCase().includes('EJECUCI'));
        const conDato = enEjec.filter(r => ['al_dia', 'leve', 'critico'].includes(r['RETRASO_ESTADO']));
        const criticos = conDato.filter(r => r['RETRASO_ESTADO'] === 'critico').length;
        const el = document.getElementById('ddf-kpi-retraso');
        const sub = document.getElementById('ddf-kpi-retraso-sub');
        if (el && el.textContent !== String(criticos)) el.textContent = criticos;
        const txt = `de ${conDato.length} con dato · ${enEjec.length - conDato.length} sin dato`;
        if (sub && sub.textContent !== txt) sub.textContent = txt;
    }

    // Bloque en la ficha del contrato
    function bloqueRetrasoFicha(row) {
        const viejo = document.getElementById('mod-retraso-block');
        if (viejo) viejo.remove();
        if (!row) return;
        const objetoEl = document.getElementById('mod-objeto');
        if (!objetoEl) return;
        const ancla = document.getElementById('mod-derivados-block') || objetoEl;
        const sheet = row['% DE RETRASO (SHEET)'];
        const sheetTxt = (sheet === null || sheet === undefined) ? SIN_DATO : DDF_FMT.pct(sheet);
        const obs = row['OBSERVACIONES GENERALES'];
        const div = document.createElement('div');
        div.id = 'mod-retraso-block';
        div.className = 'mt-3 p-3 rounded-xl border border-slate-200 bg-slate-50';
        div.innerHTML = `
            <div class="text-[10px] font-black uppercase tracking-wider text-slate-600 mb-1">Retraso (corte ${esc(window.DDF_FECHA_CORTE)})</div>
            <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-800">
                <span>Calculado: ${chipRetraso(row)}</span>
                <span>Programada: <b>${row['PROGRAMADA_CALC'] === null || row['PROGRAMADA_CALC'] === undefined ? SIN_DATO : DDF_FMT.pct(row['PROGRAMADA_CALC'])}</b></span>
                <span title="Valor de la columna % DE RETRASO del Sheet (se calcula con la fecha de hoy)">Según Sheet: <b>${esc(sheetTxt)}</b></span>
            </div>
            ${row['RETRASO_MOTIVO'] ? `<div class="mt-1 text-[10px] text-slate-500">${esc(row['RETRASO_MOTIVO'])}</div>` : ''}
            ${obs ? `<div class="mt-2 text-[10px] font-black uppercase tracking-wider text-slate-600">Observaciones</div><div class="text-xs text-slate-700 whitespace-pre-line">${esc(obs)}</div>` : ''}`;
        ancla.insertAdjacentElement('afterend', div);
    }

    const _fichaDerivados = window.renderDerivadosEnFicha;
    if (typeof _fichaDerivados === 'function') {
        window.renderDerivadosEnFicha = function (row) {
            const out = _fichaDerivados.apply(this, arguments);
            try { bloqueRetrasoFicha(row); } catch (e) { console.warn('[DDF UI] Retraso en ficha:', e); }
            return out;
        };
    }

    // ======================================================================
    // T5 · Estabilización
    // ======================================================================
    const NO_SUBREGION = /^(TODAS|VARIAS|MULTIREGIONAL|MULTIRREGIONAL|N\/A|NA|-)?$/i;

    function ajustarEstabilizacion() {
        const data = window.filteredEstabilizacion || [];
        const reales = new Set();
        let multi = 0;
        data.forEach(r => {
            const s = String(r['SUBREGION'] || r['SUBREGIÓN'] || '').trim().toUpperCase();
            if (NO_SUBREGION.test(s)) { if (s) multi++; } else reales.add(s);
        });
        const elCob = document.getElementById('kpi-estab-cobertura');
        if (elCob) {
            elCob.textContent = `${reales.size} subregion${reales.size === 1 ? '' : 'es'}`;
            elCob.title = [...reales].sort().join(', ') + (multi ? ` · ${multi} contrato(s) multiregional(es)` : '');
            const sub = elCob.nextElementSibling;
            if (sub && multi) sub.textContent = `+ ${multi} multiregional${multi === 1 ? '' : 'es'}`;
        }
        const elAct = document.getElementById('kpi-estab-activos');
        if (elAct) {
            const total = data.length;
            const activos = data.filter(r => String(r['ESTADO'] || '').toUpperCase().includes('EJECUCI')).length;
            const sub = elAct.nextElementSibling;
            if (sub) sub.textContent = total ? `${DDF_FMT.pct(activos / total, 0)} del total` : SIN_DATO;
        }
        const dir = document.getElementById('kpi-estab-director');
        const cardDir = dir && dir.closest('.kpi-card, [class*="rounded"]');
        if (cardDir && cardDir.style.display !== 'none') {
            cardDir.style.display = 'none';
            const grid = cardDir.parentElement;
            if (grid && grid.className.includes('grid-cols-5')) grid.className = grid.className.replace(/(\w+:)?grid-cols-5/g, (m, bp) => (bp || '') + 'grid-cols-4');
        }
    }

    const _estabKPIs = window.renderEstabilizacionKPIs;
    if (typeof _estabKPIs === 'function') {
        window.renderEstabilizacionKPIs = function () {
            const out = _estabKPIs.apply(this, arguments);
            try { ajustarEstabilizacion(); } catch (e) { console.warn('[DDF UI] Estabilización:', e); }
            return out;
        };
    }

    // ======================================================================
    // T4 · Botones flotantes
    // ======================================================================
    const css = document.createElement('style');
    css.id = 'ddf-ui-css';
    css.textContent = `
        /* T4: el PDF ya está en la barra de filtros; se oculta el botón flotante (se conserva en el DOM) */
        #btn-floating-export-resumen-pdf { display: none !important; }
        /* T4: asistente IA discreto */
        #diat-ai-fab-hint { display: none !important; }
        .diat-ai-fab-container { bottom: 16px !important; right: 16px !important; }
        .diat-ai-fab-btn { width: 44px !important; height: 44px !important; font-size: 18px !important;
            border: 1px solid rgba(255,255,255,0.25) !important; box-shadow: 0 4px 12px rgba(11,86,64,0.30) !important; }
        .diat-ai-fab-btn:hover { transform: scale(1.05) !important; box-shadow: 0 6px 16px rgba(11,86,64,0.40) !important; }
        .diat-ai-fab-btn .online-ping { display: none !important; }
        main { padding-bottom: 72px !important; }
        @media (max-width: 639px) {
            .diat-ai-fab-btn { width: 40px !important; height: 40px !important; font-size: 16px !important; }
        }
        /* T3: la columna Retraso no debe empujar fuera de pantalla el Avance financiero */
        table:has(> #table-body) th, #table-body > tr > td { padding-left: 12px !important; padding-right: 12px !important; }
        /* T1: números alineados en tarjetas y tablas */
        .kpi-value, #table-body td { font-variant-numeric: tabular-nums; }
    `;
    document.head.appendChild(css);

    // ======================================================================
    // T6 · Filtros compactos
    // ======================================================================
    const FILTROS_PRINCIPALES = ['filter-subregion', 'filter-estado', 'filter-tipo-contrato', 'filter-derivados'];
    const FILTROS_SECUNDARIOS = ['filter-fuente-financiacion', 'filter-contrato-num', 'filter-municipio',
        'filter-clasificacion', 'filter-vigencia', 'filter-supervisor'];
    const ETIQUETA_FILTRO = {
        'filter-subregion': 'Subregión', 'filter-estado': 'Estado', 'filter-tipo-contrato': 'Tipo',
        'filter-derivados': 'Contratos', 'filter-fuente-financiacion': 'Fuente', 'filter-contrato-num': 'N° contrato',
        'filter-municipio': 'Municipio', 'filter-clasificacion': 'Clasificación', 'filter-vigencia': 'Vigencia',
        'filter-supervisor': 'Supervisor'
    };

    function valoresFiltro(id) {
        const sel = document.getElementById(id);
        if (!sel) return [];
        if (id === 'filter-derivados') {
            return sel.value && sel.value !== 'principales' ? [sel.options[sel.selectedIndex].text] : [];
        }
        return Array.from(sel.selectedOptions || [])
            .filter(o => o.value !== '' && !/^todos$/i.test(o.value))
            .map(o => o.textContent.trim());
    }

    function limpiarFiltro(id) {
        const sel = document.getElementById(id);
        if (!sel) return;
        if (id === 'filter-derivados') {
            sel.value = 'principales';
        } else {
            Array.from(sel.options).forEach(o => { o.selected = false; });
            if (typeof sel.rebuildCustomDropdown === 'function') sel.rebuildCustomDropdown();
        }
        sel.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function montarFiltrosCompactos() {
        const panel = document.getElementById('filter-panel-collapsible');
        const grid = panel && panel.querySelector('.grid');
        if (!grid || document.getElementById('ddf-mas-filtros')) return;
        const envoltura = (id) => { const el = document.getElementById(id); return el ? el.closest('.grid > div') : null; };

        // Fila principal: 4 filtros en el orden acordado
        FILTROS_PRINCIPALES.map(envoltura).filter(Boolean).forEach(w => grid.appendChild(w));
        grid.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2';

        // "Más filtros": el resto, oculto por defecto
        const mas = document.createElement('div');
        mas.id = 'ddf-mas-filtros';
        mas.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 pt-3';
        mas.style.display = 'none'; // (el atributo hidden no basta: la clase grid lo sobrescribe)
        FILTROS_SECUNDARIOS.map(envoltura).filter(Boolean).forEach(w => mas.appendChild(w));

        const barra = document.createElement('div');
        barra.className = 'flex flex-wrap items-center gap-2 pt-3';
        barra.innerHTML = `
            <button type="button" id="ddf-btn-mas-filtros" aria-expanded="false" aria-controls="ddf-mas-filtros"
                style="font-size:11px;font-weight:700;color:#0B5640;background:#F0FDF4;border:1px solid #BBF7D0;border-radius:999px;padding:4px 12px;">
                <i class="fa-solid fa-sliders" style="font-size:10px;margin-right:4px;"></i><span>Más filtros</span>
            </button>
            <div id="ddf-chips-filtros" class="flex flex-wrap items-center gap-1.5"></div>`;
        grid.insertAdjacentElement('afterend', barra);
        barra.insertAdjacentElement('afterend', mas);

        document.getElementById('ddf-btn-mas-filtros').addEventListener('click', () => {
            const abrir = mas.style.display === 'none';
            mas.style.display = abrir ? '' : 'none';
            document.getElementById('ddf-btn-mas-filtros').setAttribute('aria-expanded', String(abrir));
            actualizarChips();
        });
        panel.addEventListener('change', () => setTimeout(actualizarChips, 0));
        const reset = document.getElementById('btn-reset-filters');
        if (reset) reset.addEventListener('click', () => setTimeout(actualizarChips, 300));
        document.getElementById('ddf-chips-filtros').addEventListener('click', (e) => {
            const b = e.target.closest('[data-ddf-quitar]');
            if (b) { limpiarFiltro(b.dataset.ddfQuitar); setTimeout(actualizarChips, 0); }
            if (e.target.closest('[data-ddf-limpiar-todo]') && reset) reset.click();
        });
        actualizarChips();
    }

    function actualizarChips() {
        const cont = document.getElementById('ddf-chips-filtros');
        const btnMas = document.getElementById('ddf-btn-mas-filtros');
        if (!cont || !btnMas) return;
        const activos = [...FILTROS_PRINCIPALES, ...FILTROS_SECUNDARIOS]
            .map(id => ({ id, vals: valoresFiltro(id) })).filter(f => f.vals.length);
        const nSec = activos.filter(f => FILTROS_SECUNDARIOS.includes(f.id)).length;
        const abierto = document.getElementById('ddf-mas-filtros').style.display !== 'none';
        const txtMas = (abierto ? 'Menos filtros' : 'Más filtros') + (nSec ? ` (${nSec})` : '');
        const span = btnMas.querySelector('span');
        if (span.textContent !== txtMas) span.textContent = txtMas;
        const html = activos.map(f => {
            const v = f.vals.length > 2 ? `${f.vals.slice(0, 2).join(', ')} +${f.vals.length - 2}` : f.vals.join(', ');
            return `<span style="display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:600;color:#334155;background:#F1F5F9;border:1px solid #E2E8F0;border-radius:999px;padding:3px 4px 3px 10px;" title="${esc(f.vals.join(', '))}">
                ${esc(ETIQUETA_FILTRO[f.id])}: ${esc(v)}
                <button type="button" data-ddf-quitar="${f.id}" aria-label="Quitar filtro ${esc(ETIQUETA_FILTRO[f.id])}"
                    style="width:18px;height:18px;border-radius:999px;color:#64748B;line-height:1;">✕</button></span>`;
        }).join('') + (activos.length ? `<button type="button" data-ddf-limpiar-todo style="font-size:11px;font-weight:700;color:#0B5640;text-decoration:underline;margin-left:4px;">Limpiar todo</button>` : '');
        if (cont.dataset.html !== html) { cont.innerHTML = html; cont.dataset.html = html; }
    }

    // ======================================================================
    // T7 · Orden del Resumen e índice de secciones
    // ======================================================================
    function reordenarResumen() {
        const tab = document.getElementById('tab-resumen');
        if (!tab || document.getElementById('ddf-indice')) return;
        const tabla = tab.querySelector(':scope > section.table-section');
        const resumenCard = document.getElementById('summary-card-container');
        const kpis = document.getElementById('kpi-total') && document.getElementById('kpi-total').closest('#tab-resumen > section');
        const mapa = tab.querySelector(':scope > section.grid');
        const graficos = document.getElementById('section-charts-territorial');
        const filtros = tab.querySelector(':scope > section.filter-section');
        if (!tabla || !resumenCard || !kpis || !filtros) return;

        // Nuevo orden: KPIs → (ficha resumen) → Directorio → Mapa y alertas → Gráficos
        resumenCard.insertAdjacentElement('afterend', tabla);

        if (!kpis.id) kpis.id = 'ddf-sec-resumen';
        if (!tabla.id) tabla.id = 'ddf-sec-contratos';
        if (mapa && !mapa.id) mapa.id = 'ddf-sec-mapa';
        const secciones = [
            [kpis.id, 'Resumen'], [tabla.id, 'Contratos'],
            mapa ? [mapa.id, 'Mapa y alertas'] : null, graficos ? [graficos.id, 'Gráficos'] : null
        ].filter(Boolean);
        const nav = document.createElement('nav');
        nav.id = 'ddf-indice';
        nav.setAttribute('aria-label', 'Secciones del resumen');
        nav.className = 'flex flex-wrap items-center gap-1';
        nav.style.cssText = 'margin-top:10px;padding:0 4px;font-size:12px;font-weight:600;';
        nav.innerHTML = secciones.map(([id, txt], i) =>
            `${i ? '<span style="color:#CBD5E1">·</span>' : ''}<a href="#${id}" data-ddf-ir="${id}" style="color:#0B5640;padding:2px 6px;border-radius:6px;">${txt}</a>`).join('');
        filtros.insertAdjacentElement('afterend', nav);
        nav.addEventListener('click', (e) => {
            const a = e.target.closest('[data-ddf-ir]');
            if (!a) return;
            e.preventDefault();
            const dest = document.getElementById(a.dataset.ddfIr);
            if (dest) dest.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    }

    // ======================================================================
    // Arranque: observador único
    // ======================================================================
    let pendiente = false;
    const porRevisar = new Set();
    function procesar() {
        pendiente = false;
        const nodos = [...porRevisar];
        porRevisar.clear();
        try { nodos.forEach(normalizarNodo); } catch (e) { console.warn('[DDF UI] Normalizador:', e); }
        try { TARJETAS_DINERO.forEach(id => abreviarTarjeta(document.getElementById(id))); } catch (e) { /* noop */ }
        try { if (window.rawData && window.rawData.length) actualizarTarjetaRetraso(); } catch (e) { console.warn('[DDF UI] Tarjeta retraso:', e); }
        try { actualizarChips(); } catch (e) { /* noop */ }
    }
    function programar(n) {
        porRevisar.add(n);
        // setTimeout (no requestAnimationFrame): así también corre con la pestaña en segundo plano
        if (!pendiente) { pendiente = true; setTimeout(procesar, 40); }
    }
    function iniciar() {
        const raiz = document.body;
        try { montarFiltrosCompactos(); } catch (e) { console.warn('[DDF UI] Filtros compactos:', e); }
        try { reordenarResumen(); } catch (e) { console.warn('[DDF UI] Orden del resumen:', e); }
        programar(raiz);
        new MutationObserver(muts => {
            for (const m of muts) {
                if (m.type === 'characterData') programar(m.target);
                else m.addedNodes.forEach(programar);
            }
        }).observe(raiz, { childList: true, subtree: true, characterData: true });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();

    console.info('[DDF UI] Ajustes de interfaz v1.1 cargados.');
})();
