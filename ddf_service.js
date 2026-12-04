/**
 * ==============================================================================================
 * DIRECCIÓN DE DESARROLLO FÍSICO — GOBERNACIÓN DE ANTIOQUIA
 * Capa de Datos, Servicios y Componentes Especializados
 * Director: Juan Diego Aguirre Londoño
 * ==============================================================================================
 */

(function () {
    console.info('[DDF] Inicializando módulo institucional Dirección de Desarrollo Físico v3.0...');

    // Identidad Institucional
    window.DDF_INSTITUTIONAL = {
        entidad: "GOBERNACIÓN DE ANTIOQUIA",
        secretaria: "SECRETARÍA DE INFRAESTRUCTURA FÍSICA",
        direccion: "DIRECCIÓN DE DESARROLLO FÍSICO",
        director: "JUAN DIEGO AGUIRRE LONDOÑO",
        version: "3.0.0",
        fechaCorte: new Date().toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' })
    };

    // Indicadores Oficiales Activos (Exactamente los 2 establecidos según requerimiento institucional)
    window.indicadoresEstrategicos = {
        "VÍAS SECUNDARIAS MANTENIDAS": {
            label: "Vías Secundarias Mantenidas",
            unit: "km",
            tipo: "km",
            col: "MANTENIDA (S)",
            color: "#059669",
            bgLight: "#ECFDF5",
            border: "#A7F3D0",
            icon: "fa-road",
            metas: { todos: 5000, "2024": 5000, "2025": 5000, "2026": 5000, "2027": 5000 }
        },
        "VÍAS SECUNDARIAS MEJORADAS": {
            label: "Vías Secundarias Mejoradas",
            unit: "km",
            tipo: "km",
            col: "MEJORADA (S)",
            color: "#2563EB",
            bgLight: "#EFF6FF",
            border: "#BFDBFE",
            icon: "fa-road-circle-check",
            metas: { todos: 1040, "2024": 140, "2025": 250, "2026": 300, "2027": 350 }
        }
    };

    // Indicadores Ocultos (mantenidos solo para soporte/compatibilidad)
    window.indicadoresOcultos = {
        "VÍAS TERCIARIAS MANTENIDAS": {
            label: "Vías Terciarias Mantenidas",
            unit: "km",
            tipo: "km",
            col: "MANTENIDA (T)",
            color: "#D97706",
            bgLight: "#FFFBEB",
            border: "#FDE68A",
            icon: "fa-trowel-bricks",
            metas: { todos: 10000, "2024": 1000, "2025": 3000, "2026": 3000, "2027": 3000 }
        },
        "VÍAS TERCIARIAS MEJORADAS": {
            label: "Vías Terciarias Mejoradas",
            unit: "km",
            tipo: "km",
            col: "MEJORADA (T)",
            color: "#7C3AED",
            bgLight: "#F5F3FF",
            border: "#DDD6FE",
            icon: "fa-wrench",
            metas: { todos: 500, "2024": 50, "2025": 150, "2026": 100, "2027": 200 }
        }
    };

    // Subregiones oficiales y colores
    window.DDF_SUBREGIONES = [
        "ÁREA METROPOLITANA",
        "BAJO CAUCA",
        "MAGDALENA MEDIO",
        "NORDESTE",
        "NORTE",
        "OCCIDENTE",
        "ORIENTE",
        "SUROESTE",
        "URABÁ"
    ];

    window.DDF_SUBREGION_COLORS = {
        'ÁREA METROPOLITANA': '#10B981',
        'BAJO CAUCA': '#F59E0B',
        'MAGDALENA MEDIO': '#EF4444',
        'NORDESTE': '#8B5CF6',
        'NORTE': '#EC4899',
        'OCCIDENTE': '#06B6D4',
        'ORIENTE': '#3B82F6',
        'SUROESTE': '#14B8A6',
        'URABÁ': '#84CC16',
        'TODAS': '#0B5640'
    };

    // Helper: Formateo numérico y de moneda
    window.formatCOP = function (val) {
        return '$ ' + Number(val || 0).toLocaleString('es-CO', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    };

    window.formatKm = function (val) {
        return Number(val || 0).toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' km';
    };

    window.formatCleanNum = function (val) {
        return Number(val || 0).toLocaleString('es-CO');
    };

    // Helper: Limpiar y normalizar identificador de contrato (eliminar notación científica)
    window.formatContractNumber = function (val) {
        if (val === null || val === undefined) return '';
        let s = String(val).trim();
        if (/^[0-9]+(\.[0-9]+)?[eE]\+?[0-9]+$/.test(s)) {
            const num = Number(s);
            if (!isNaN(num)) return Math.round(num).toString();
        }
        if (/^[0-9]+\.0$/.test(s)) {
            return s.slice(0, -2);
        }
        return s;
    };

    // Helper: Parsear fechas seriales de Excel
    window.parseExcelDate = function (val) {
        if (val === null || val === undefined || val === '') return '';
        const num = Number(val);
        if (!isNaN(num) && num > 20000 && num < 70000) {
            const date = new Date(Math.round((num - 25569) * 86400 * 1000));
            const day = String(date.getUTCDate()).padStart(2, '0');
            const month = String(date.getUTCMonth() + 1).padStart(2, '0');
            const year = date.getUTCFullYear();
            return `${day}/${month}/${year}`;
        }
        return String(val).trim();
    };

    window.parseNumClean = function (val) {
        if (val === null || val === undefined || val === '') return 0;
        if (typeof val === 'number') return isNaN(val) ? 0 : val;
        let s = String(val).trim().replace(/\$/g, '').replace(/\s+/g, '');
        if (s.includes('.') && s.includes(',')) {
            s = s.replace(/\./g, '').replace(',', '.');
        } else if (s.includes(',')) {
            s = s.replace(',', '.');
        }
        const n = parseFloat(s);
        return isNaN(n) ? 0 : n;
    };

    // ===== T3 · % de retraso calculado =====
    // Fecha de corte de los datos del tablero (dd/mm/aaaa). Cambiar aquí cuando se actualice el corte.
    window.DDF_FECHA_CORTE = window.DDF_FECHA_CORTE || '15/10/2026';

    // 'dd/mm/aaaa' -> Date (UTC) o null
    window.ddfFechaDMY = function (s) {
        const m = String(s || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        if (!m) return null;
        const d = Number(m[1]), mo = Number(m[2]), y = Number(m[3]);
        const dt = new Date(Date.UTC(y, mo - 1, d));
        return (dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d) ? dt : null;
    };

    // Devuelve { programada (0–1 | null), retraso (fracción | null), estado, motivo, fechasARevisar }
    // estado: 'al_dia' | 'leve' | 'critico' | 'no_aplica' | 'sin_dato'
    window.calcularRetrasoDDF = function ({ estado, fechaInicio, fechaFin, fisicaCruda }) {
        const corte = window.ddfFechaDMY(window.DDF_FECHA_CORTE);
        const ini = window.ddfFechaDMY(fechaInicio);
        const fin = window.ddfFechaDMY(fechaFin);

        // Ejecución física: solo si la celda trae un número (no vacío, no "N/A")
        let fisica = null;
        const crudo = String(fisicaCruda === undefined || fisicaCruda === null ? '' : fisicaCruda).trim();
        if (crudo !== '' && /\d/.test(crudo) && !/[a-z]/i.test(crudo.replace('%', ''))) {
            const n = window.parseNumClean(crudo.replace('%', ''));
            // Mismo criterio que el resto del tablero: valores ≤ 1 son fracción, mayores son porcentaje
            fisica = crudo.includes('%') ? n / 100 : (n > 1 ? n / 100 : n);
        }

        let fechasARevisar = false;
        if (ini && fin && fin < ini) fechasARevisar = true;
        if (ini && corte && ini > corte && fisica !== null && fisica > 0) fechasARevisar = true;

        let programada = null;
        if (ini && fin && corte && fin > ini) {
            programada = Math.min(1, Math.max(0, (corte - ini) / (fin - ini)));
        }

        const enEjecucion = String(estado || '').toUpperCase().includes('EJECUCI');
        if (!enEjecucion) {
            return { programada, retraso: null, estado: 'no_aplica', motivo: 'Solo se calcula para contratos en ejecución', fechasARevisar };
        }
        if (fechasARevisar) {
            return { programada: null, retraso: null, estado: 'sin_dato', motivo: 'Revisar fechas en el Sheet', fechasARevisar };
        }
        if (fisica === null) {
            return { programada, retraso: null, estado: 'sin_dato', motivo: 'Sin ejecución física en el Sheet', fechasARevisar };
        }
        if (programada === null) {
            return { programada, retraso: null, estado: 'sin_dato', motivo: 'Faltan fechas de inicio o fin', fechasARevisar };
        }
        const retraso = fisica - programada;
        const est = retraso >= 0 ? 'al_dia' : (retraso >= -0.10 ? 'leve' : 'critico');
        return { programada, retraso, estado: est, motivo: '', fechasARevisar };
    };

    // Valor numérico de una celda de porcentaje del Sheet (fracción). null si está vacía o no es número.
    window.ddfFraccionSheet = function (v) {
        if (v === null || v === undefined) return null;
        if (typeof v === 'number') return isNaN(v) ? null : v;
        const s = String(v).trim();
        if (s === '' || !/\d/.test(s) || /[a-z]/i.test(s.replace('%', ''))) return null;
        const n = window.parseNumClean(s.replace('%', ''));
        return s.includes('%') ? n / 100 : n;
    };

    // % de retraso tomado del Sheet (columnas EJECUCIÓN FÍSICA PROGRAMADA y % DE RETRASO, copiadas del
    // INFORME CONTRATOS 15-10-2026). Devuelve null si la fila no trae retraso, para usar el cálculo.
    window.retrasoDesdeSheetDDF = function ({ estado, retrasoCrudo, programadaCruda }) {
        const retraso = window.ddfFraccionSheet(retrasoCrudo);
        if (retraso === null) return null;
        const programada = window.ddfFraccionSheet(programadaCruda);
        const fuente = 'sheet';
        const enEjecucion = String(estado || '').toUpperCase().includes('EJECUCI');
        if (!enEjecucion) {
            return { programada, retraso: null, estado: 'no_aplica', motivo: 'Solo se cuenta para contratos en ejecución', fechasARevisar: false, fuente };
        }
        const est = retraso >= 0 ? 'al_dia' : (retraso >= -0.10 ? 'leve' : 'critico');
        return { programada, retraso, estado: est, motivo: '', fechasARevisar: false, fuente };
    };

    // Normalizador de indicadores
    window.normalizarIndicador = function (ind) {
        if (!ind) return "";
        const s = String(ind).toUpperCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/[^A-Z0-9 ]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

        if (s.includes("SECUNDARIA") && (s.includes("MANTEN") || s.includes("MANT"))) return "VÍAS SECUNDARIAS MANTENIDAS";
        if (s.includes("SECUNDARIA") && (s.includes("MEJOR") || s.includes("MEJ"))) return "VÍAS SECUNDARIAS MEJORADAS";
        if (s.includes("TERCIARIA") && (s.includes("MANTEN") || s.includes("MANT"))) return "VÍAS TERCIARIAS MANTENIDAS";
        if (s.includes("TERCIARIA") && (s.includes("MEJOR") || s.includes("MEJ"))) return "VÍAS TERCIARIAS MEJORADAS";
        if (s.includes("MANTENIMIENTO") && s.includes("SECUNDARIA")) return "VÍAS SECUNDARIAS MANTENIDAS";
        if (s.includes("MEJORAMIENTO") && s.includes("SECUNDARIA")) return "VÍAS SECUNDARIAS MEJORADAS";
        if (s.includes("MANTENIMIENTO") && s.includes("TERCIARIA")) return "VÍAS TERCIARIAS MANTENIDAS";
        if (s.includes("MEJORAMIENTO") && s.includes("TERCIARIA")) return "VÍAS TERCIARIAS MEJORADAS";
        return "";
    };

    // ==============================================================================================
    // 1. CARGA Y PROCESAMIENTO DE DATOS DESDE GOOGLE SHEETS
    // ==============================================================================================
    window.hydrateFromBundle = function () {
        if (window.DDF_BUNDLED_DATA && Array.isArray(window.DDF_BUNDLED_DATA) && window.DDF_BUNDLED_DATA.length > 0) {
            window.rawData = JSON.parse(JSON.stringify(window.DDF_BUNDLED_DATA));
            window.baseExcelData = JSON.parse(JSON.stringify(window.rawData));
            window.filteredData = [...window.rawData];
            if (typeof filteredData !== 'undefined') {
                filteredData = window.filteredData;
                rawData = window.rawData;
            }
            console.info(`[DDF] Hidratación instantánea completada: ${window.rawData.length} contratos cargados.`);

            const loader = document.getElementById('dashboard-loader');
            if (loader) loader.style.display = 'none';
            const appLayout = document.getElementById('app-layout');
            if (appLayout) appLayout.style.display = 'flex';
            const mainContent = document.getElementById('main-content');
            if (mainContent) mainContent.style.display = 'block';

            const fechaEl = document.getElementById('fecha-actualizacion');
            if (fechaEl) {
                fechaEl.textContent = new Date().toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
            }

            if (typeof window.applyFilters === 'function') {
                window.applyFilters();
            }
            if (typeof window.initMantenimientosTab === 'function') {
                window.initMantenimientosTab();
            }
            if (typeof window.initEstabilizacionTab === 'function') {
                window.initEstabilizacionTab();
            }
            return true;
        }
        return false;
    };

    window.loadExcelFile = async function () {
        // Hidratar inmediatamente desde el bundle local para respuesta en 0ms
        if (!window.rawData || window.rawData.length === 0) {
            window.hydrateFromBundle();
        }

        // Copia de Control_Contratos en la carpeta "Piloto Dashboard" (compartida: cualquiera con el enlace, lector)
        const sheetId = '1LuI8VcH7_HOhUFJmSns3cqcMUe2nKlhI5K8k9SayW7A';
        const sheetUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=xlsx&t=${Date.now()}`;
        const localUrl = './data/convenios.xlsx';

        const fechaEl = document.getElementById('fecha-actualizacion');
        if (fechaEl && (!window.rawData || window.rawData.length === 0)) {
            fechaEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1 text-emerald-600"></i>Sincronizando con Google Sheets...';
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);

        try {
            console.info('[DDF] Sincronizando con Google Sheets institucional:', sheetUrl);
            const response = await fetch(sheetUrl, { signal: controller.signal });
            clearTimeout(timeoutId);
            if (!response.ok) throw new Error(`HTTP ${response.status} al conectar con Google Sheets`);

            const arrayBuffer = await response.arrayBuffer();
            window.processExcelData(arrayBuffer);
            console.info('[DDF] Datos sincronizados en vivo desde Google Sheets exitosamente.');
        } catch (error) {
            clearTimeout(timeoutId);
            console.warn('[DDF] Sincronización remota omitida/fallida (usando datos consolidados):', error.name === 'AbortError' ? 'Tiempo límite de red (15s)' : error.message);
            if (!window.rawData || window.rawData.length === 0) {
                try {
                    const fallbackResponse = await fetch(localUrl);
                    if (!fallbackResponse.ok) throw new Error('No se pudo cargar el archivo local de respaldo');

                    const arrayBuffer = await fallbackResponse.arrayBuffer();
                    window.processExcelData(arrayBuffer);
                    console.info('[DDF] Datos cargados exitosamente desde respaldo local.');
                } catch (localError) {
                    window.hydrateFromBundle();
                }
            }
        }
    };

    window.loadDDFExcelFile = window.loadExcelFile;
    window.processExcelData = function (data) {
        if (typeof XLSX === 'undefined') {
            alert("Error: SheetJS (XLSX) no está cargado.");
            return;
        }

        const workbook = XLSX.read(data, { type: 'array' });
        console.info('[DDF] Hojas disponibles en el archivo:', workbook.SheetNames);

        // Seleccionar CONSOLIDADO prioritariamente
        const targetSheetName = workbook.SheetNames.includes('CONSOLIDADO') ? 'CONSOLIDADO' : workbook.SheetNames[0];
        const worksheet = workbook.Sheets[targetSheetName];

        // Guardar hojas secundarias para enriquecimiento si existen
        try {
            if (workbook.Sheets['RENTAN 1']) {
                window.rentan1Raw = XLSX.utils.sheet_to_json(workbook.Sheets['RENTAN 1'], { header: 1 });
            }
            if (workbook.Sheets['RENTAN 2 (ACUM)']) {
                window.rentan2AcumRaw = XLSX.utils.sheet_to_json(workbook.Sheets['RENTAN 2 (ACUM)'], { header: 1 });
            }
            if (workbook.Sheets['SUBREGIONES']) {
                window.subregionesRaw = XLSX.utils.sheet_to_json(workbook.Sheets['SUBREGIONES'], { header: 1 });
            }
        } catch (e) {
            console.warn('[DDF] Aviso procesando hojas auxiliares:', e);
        }

        const json = XLSX.utils.sheet_to_json(worksheet, { defval: "" }).map(r => Object.assign(r, { 'HOJA ORIGEN': targetSheetName }));
        // Contratos derivados: hoja aparte, con el N° del contrato padre en la columna CONTRATO PADRE
        if (workbook.Sheets['CONTRATOS DERIVADOS']) {
            const derivRows = XLSX.utils.sheet_to_json(workbook.Sheets['CONTRATOS DERIVADOS'], { defval: "" })
                .map(r => Object.assign(r, { 'HOJA ORIGEN': 'CONTRATOS DERIVADOS' }));
            console.info(`[DDF] Hoja CONTRATOS DERIVADOS: ${derivRows.length} filas.`);
            json.push(...derivRows);
        }

        // Helper tolerante a nombres de columnas con acentos, espacios y caracteres especiales
        function colFinder(row) {
            const keys = Object.keys(row);
            const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
            return function (...candidates) {
                for (let c of candidates) {
                    if (row[c] !== undefined && String(row[c]).trim() !== '') return row[c];
                    const normC = norm(c);
                    for (let k of keys) {
                        if (norm(k) === normC && String(row[k]).trim() !== '') return row[k];
                    }
                }
                return '';
            };
        }

        const parsedRows = json.map((row, idx) => {
            const c = colFinder(row);

            const nContrato = window.formatContractNumber(c('N° CONTRATO', 'N° DE CONTRATO', 'NUMERO CONTRATO', 'CONTRATO', 'CONVENIO'));
            if (!nContrato) return null; // Saltar filas vacías sin identificador

            const tipoContrato = String(c('TIPO DE CONTRATO', 'TIPO CONTRATO', 'TIPO') || '').trim().toUpperCase();
            const fuenteFinanciacion = String(c('FUENTE DE FINANCIACIÓN', 'FUENTE DE FINANCIACION', 'FUENTE') || '').trim().toUpperCase();
            const clasificacion = String(c('CLASIFICACIÓN', 'CLASIFICACION') || '').trim().toUpperCase();

            let vigencia = String(c('VIGENCIA') || '').trim();
            if (vigencia.endsWith('.0')) vigencia = vigencia.slice(0, -2);
            if (!vigencia) vigencia = 'Sin Año';

            const estado = String(c('ESTADO', 'ESTADO CONTRACTUAL', 'ESTADO CONVENIO') || '').trim().toUpperCase();
            const supervisor = String(c('SUPERVISOR', 'NOMBRE SUPERVISOR') || '').trim();
            const supervisorApoyo = String(c('SUPERVISOR DE APOYO', 'SUPERVISOR APOYO') || '').trim();
            const contratista = String(c('CONTRATISTA', 'NOMBRE CONTRATISTA') || '').trim();
            const conformacionPlural = String(c('CONFORMACIÓN CONTRATISTA PLURAL', 'CONFORMACION CONTRATISTA PLURAL') || '').trim();
            const objeto = String(c('OBJETO', 'OBJETO CONTRACTUAL') || '').trim();
            const descripcion = String(c('DESCRIPCIÓN', 'DESCRIPCION') || '').trim();

            let subregion = String(c('SUBREGION', 'SUBREGIÓN') || '').trim().toUpperCase();
            let municipio = String(c('MUNICIPIO', 'MUNICIPIOS') || '').trim().toUpperCase();

            // Valores financieros
            const valInicial = window.parseNumClean(c('VALOR INICIAL'));
            const cantAdiciones = parseInt(window.parseNumClean(c('CANTIDAD DE ADICIONES'))) || 0;

            const adic1 = window.parseNumClean(c('ADICIÓN 1', 'ADICION 1'));
            const adic2 = window.parseNumClean(c('ADICIÓN 2', 'ADICION 2'));
            const adic3 = window.parseNumClean(c('ADICIÓN 3', 'ADICION 3'));
            const adic4 = window.parseNumClean(c('ADICIÓN 4', 'ADICION 4'));
            const adic5 = window.parseNumClean(c('ADICIÓN 5', 'ADICION 5'));
            const adic6 = window.parseNumClean(c('ADICIÓN 6', 'ADICION 6'));
            const adic7 = window.parseNumClean(c('ADICIÓN 7', 'ADICION 7'));
            const adic8 = window.parseNumClean(c('ADICIÓN 8', 'ADICION 8'));
            const valTotalAdic = window.parseNumClean(c('VALOR TOTAL ADICIONES', 'TOTAL ADICIONES'));

            let valTotal = window.parseNumClean(c('VALOR TOTAL ', 'VALOR TOTAL', 'VALOR TOTAL CON ADICIONES'));
            if (valTotal === 0 && (valInicial > 0 || valTotalAdic > 0)) {
                valTotal = valInicial + valTotalAdic;
            }

            let aporteDepto = window.parseNumClean(c('APORTE DEPARTAMENTO', 'DEPARTAMENTO'));
            let aporteMun = window.parseNumClean(c('APORTE MUNICIPIO', 'MUNICIPIO'));
            if (aporteDepto === 0 && valTotal > 0) {
                aporteDepto = Math.max(0, (valInicial || valTotal) - aporteMun);
            }

            const valActasOtras = window.parseNumClean(c('VALOR ACTAS OTRAS VIGENCIAS'));
            const valActas2024 = window.parseNumClean(c('VALOR ACTAS 2024'));
            const valActas2025 = window.parseNumClean(c('VALOR ACTAS 2025'));

            let valTotalPagado = window.parseNumClean(c('VALOR TOTAL PAGADO', 'TOTAL PAGADO'));
            if (valTotalPagado === 0 && (valActasOtras > 0 || valActas2024 > 0 || valActas2025 > 0)) {
                valTotalPagado = valActasOtras + valActas2024 + valActas2025;
            }

            let diferencia = window.parseNumClean(c('DIFERENCIA'));
            if (diferencia === 0 && valTotal > 0) {
                diferencia = Math.max(0, valTotal - valTotalPagado);
            }

            const cuentaIdea = String(c('CUENTA IDEA') || '').trim();
            const estadoCuentaIdea = String(c('ESTADO DE CUENTA IDEA', 'ESTADO CUENTA IDEA') || '').trim();

            // Kilómetros y ejecución
            let alcanceKm = window.parseNumClean(c('ALCANCE (KM)', 'ALCANCE KM', 'ALCANCE'));
            let mejS = window.parseNumClean(c('MEJORADA (S)', 'MEJORADAS (S)'));
            let mantS = window.parseNumClean(c('MANTENIDA (S)', 'MANTENIDAS (S)'));
            let mejT = window.parseNumClean(c('MEJORADA (T)', 'MEJORADAS (T)'));
            let mantT = window.parseNumClean(c('MANTENIDA (T)', 'MANTENIDAS (T)'));
            let alcanceEjecKm = window.parseNumClean(c('ALCANCE EJECUTADO (KM)', 'ALCANCE EJECUTADO'));


            let pfis = window.parseNumClean(c('EJECUCIÓN FÍSICA', 'EJECUCION FISICA', '% EJECUCION FISICA'));
            if (pfis > 0 && pfis <= 1) pfis *= 100;
            let pfin = window.parseNumClean(c('EJECUCIÓN FINANCIERA', 'EJECUCION FINANCIERA', '% EJECUCION FINANCIERA'));
            if (pfin > 0 && pfin <= 1) pfin *= 100;
            if (pfin === 0 && valTotal > 0 && valTotalPagado > 0) {
                pfin = (valTotalPagado / valTotal) * 100;
            }

            // Fechas
            const fechaSuscripcion = window.parseExcelDate(c('FECHA DE SUSCRIPCIÓN DEL CONTRATO', 'FECHA DE SUSCRIPCION DEL CONTRATO', 'FECHA DE SUSCRIPCION'));
            const fechaInicio = window.parseExcelDate(c('FECHA INICIO', 'FECHA DE INICIO', 'FECHA DE ACTA DE INICIO'));
            const fechaTerminacionInicial = window.parseExcelDate(c('FECHA DE TERMINACIÓN INICIAL', 'FECHA DE TERMINACION INICIAL'));
            const plazoInicialMeses = window.parseNumClean(c('PLAZO INCIAL (MESES)', 'PLAZO INICIAL (MESES)', 'PLAZO INICIAL'));
            const prorrogas = String(c('PRÓRROGAS', 'PRORROGAS') || '').trim();
            const inicioFinProrroga = String(c('INICIO - FIN PRÓRROGA', 'INICIO - FIN PRORROGA') || '').trim();
            const fechaMaximaProrroga = window.parseExcelDate(c('FECHA MÁXIMA PRÓRROGA', 'FECHA MAXIMA PRORROGA'));
            const suspensiones = String(c('SUSPENSIONES') || '').trim();
            const fechaInicioSusp = window.parseExcelDate(c('FECHA INICIO DE SUSPENSIÓN', 'FECHA INICIO DE SUSPENSION'));
            const fechaFinSusp = window.parseExcelDate(c('FECHA FIN DE SUSPENSIÓN', 'FECHA FIN DE SUSPENSION'));
            const fechaReanudacionNFT = window.parseExcelDate(c('FECHA DE REANUDACIÓN / NUEVA FECHA DE TERMINACIÓN (NFT)', 'FECHA DE REANUDACION / NUEVA FECHA DE TERMINACION (NFT)', 'NUEVA FECHA DE TERMINACION'));
            const fechaFin = window.parseExcelDate(c('FECHA FIN ', 'FECHA FIN', 'FECHA DE TERMINACION'));
            const fechaActaTerminacion = window.parseExcelDate(c('FECHA ACTA DE TERMINACIÓN', 'FECHA ACTA DE TERMINACION'));
            const fechaLiquidacion = window.parseExcelDate(c('FECHA DE LIQUIDACIÓN', 'FECHA DE LIQUIDACION'));

            // Observaciones
            const obsTecnicas = String(c('OBSERVACIONES  TÉCNICAS', 'OBSERVACIONES TÉCNICAS', 'OBSERVACIONES TECNICAS') || '').trim();
            const obsAdminJurFin = String(c('OBSERVACIONES ADMINISTRATIVAS, JURIDICAS Y FINANCIERAS', 'OBSERVACIONES ADMINISTRATIVAS, JURÍDICAS Y FINANCIERAS', 'OBSERVACIONES ADMINISTRATIVAS') || '').trim();
            const obsRegalias = String(c('OBSERVACIONES REGALÍAS', 'OBSERVACIONES REGALIAS') || '').trim();
            const obsAmbientales = String(c('OBSERVACIONES AMBIENTALES') || '').trim();
            const obsSociales = String(c('OBSERVACIONES SOCIALES') || '').trim();
            const obsPrediales = String(c('OBSERVACIONES PREDIALES') || '').trim();
            const actividadesEjecucion = String(c('ACTIVIDADES EN EJECUCIÓN', 'ACTIVIDADES EN EJECUCION') || '').trim();
            const revisionPlazo = String(c('REVISIÓN DE PLAZO', 'REVISION DE PLAZO') || '').trim();
            const semaforo = String(c('SEMAFORO', 'SEMÁFORO') || '').trim();
            const resumenVigencia = String(c('RESUMEN VIGENCIA') || '').trim();
            const resumenFin = String(c('RESUMEN FIN') || '').trim();
            let indicador = String(c('INDICADOR') || '').trim();
            const viaPriorizada = String(c('VIA_PRIORIZADA', 'VIA PRIORIZADA') || '').trim();
            // Derivados: en la hoja CONTRATOS DERIVADOS, CONTRATO PADRE trae el N° del padre.
            // En CONSOLIDADO, la columna DERIVADO dice SI/NO (si el contrato tiene derivados).
            const esFilaDerivada = row['HOJA ORIGEN'] === 'CONTRATOS DERIVADOS';
            const derivadoDe = esFilaDerivada ? window.formatContractNumber(c('CONTRATO PADRE', 'N° CONTRATO PADRE')) : '';
            const tieneDerivadosSheet = esFilaDerivada ? '' : String(c('TIENE DERIVADOS', 'DERIVADO') || '').trim().toUpperCase();
            const obsDerivado = String(c('OBSERVACIÓN DERIVADO', 'OBSERVACION DERIVADO') || '').trim();

            // T3 · Programada y % de retraso. Prioridad: valores del Sheet (copiados del INFORME CONTRATOS
            // 15-10-2026). Si el Sheet no los trae, se calculan a la fecha de corte (no con la fecha de hoy).
            const retrasoSheetCrudo = c('% DE RETRASO', '% DE RETRASO ');
            const programadaSheetCruda = c('EJECUCIÓN FÍSICA PROGRAMADA', 'EJECUCION FISICA PROGRAMADA');
            const retraso = window.retrasoDesdeSheetDDF({
                estado,
                retrasoCrudo: retrasoSheetCrudo,
                programadaCruda: programadaSheetCruda
            }) || window.calcularRetrasoDDF({
                estado,
                fechaInicio,
                fechaFin,
                fisicaCruda: c('EJECUCIÓN FÍSICA', 'EJECUCION FISICA', '% EJECUCION FISICA')
            });
            const observacionesGenerales = String(c('OBSERVACIONES') || '').trim();

            return Object.assign({}, row, {
                'PROGRAMADA_CALC': retraso.programada,
                'RETRASO_CALC': retraso.retraso,
                'RETRASO_ESTADO': retraso.estado,
                'RETRASO_MOTIVO': retraso.motivo,
                'FECHAS_A_REVISAR': retraso.fechasARevisar,
                'RETRASO_FUENTE': retraso.fuente || 'calculado',
                '% DE RETRASO (SHEET)': retrasoSheetCrudo === '' ? null : window.parseNumClean(retrasoSheetCrudo),
                'OBSERVACIONES GENERALES': observacionesGenerales,
                'N° CONTRATO': nContrato,
                'CONVENIO': nContrato,
                'NUMERO_CONTRATO': nContrato,
                'TIPO DE CONTRATO': tipoContrato,
                'FUENTE DE FINANCIACIÓN': fuenteFinanciacion,
                'CLASIFICACIÓN': clasificacion,
                'CLASIFICACION': clasificacion,
                'VIGENCIA': vigencia,
                'ESTADO': estado,
                'ESTADO CONVENIO': estado,
                'SUPERVISOR': supervisor,
                'SUPERVISOR DE APOYO': supervisorApoyo,
                'CONTRATISTA': contratista,
                'CONFORMACIÓN CONTRATISTA PLURAL': conformacionPlural,
                'OBJETO': objeto,
                'DESCRIPCIÓN': descripcion,
                'VIA_PRIORIZADA': viaPriorizada,
                'SUBREGION': subregion,
                'SUBREGIÓN': subregion,
                'MUNICIPIO': municipio,
                'VALOR INICIAL': valInicial,
                'APORTE DEPARTAMENTO': aporteDepto || valTotal,
                'ADICION DEPARTAMENTO': valTotalAdic,
                'APORTE MUNICIPIO': aporteMun,
                'CANTIDAD DE ADICIONES': cantAdiciones,
                'ADICIÓN 1': adic1, 'ADICIÓN 2': adic2, 'ADICIÓN 3': adic3, 'ADICIÓN 4': adic4,
                'ADICIÓN 5': adic5, 'ADICIÓN 6': adic6, 'ADICIÓN 7': adic7, 'ADICIÓN 8': adic8,
                'VALOR TOTAL ADICIONES': valTotalAdic,
                'VALOR TOTAL ': valTotal,
                'VALOR TOTAL': valTotal,
                'VALOR TOTAL CON ADICIONES': valTotal,
                'VALOR ACTAS OTRAS VIGENCIAS': valActasOtras,
                'VALOR ACTAS 2024': valActas2024,
                'VALOR ACTAS 2025': valActas2025,
                'VALOR TOTAL PAGADO': valTotalPagado,
                'VALOR TOTAL DESEMBOLSADO': valTotalPagado,
                'VALOR TOTAL AUTORIZADO': valTotalPagado,
                'DIFERENCIA': diferencia,
                'CUENTA IDEA': cuentaIdea,
                'ESTADO DE CUENTA IDEA': estadoCuentaIdea,
                'ALCANCE (KM)': alcanceKm,
                'MEJORADA (S)': mejS,
                'MANTENIDA (S)': mantS,
                'MEJORADA (T)': mejT,
                'MANTENIDA (T)': mantT,
                'ALCANCE EJECUTADO (KM)': alcanceEjecKm,
                'EJECUCIÓN FÍSICA': pfis,
                'FISICO_NORM': pfis,
                'EJECUCIÓN FINANCIERA': pfin,
                'FINANCIERO_NORM': pfin,
                'FECHA DE SUSCRIPCIÓN DEL CONTRATO': fechaSuscripcion,
                'FECHA DE SUSCRIPCION': fechaSuscripcion,
                'FECHA INICIO': fechaInicio,
                'FECHA DE ACTA DE INICIO': fechaInicio,
                'FECHA DE TERMINACIÓN INICIAL': fechaTerminacionInicial,
                'FECHA DE TERMINACION': fechaFin || fechaTerminacionInicial,
                'PLAZO INCIAL (MESES)': plazoInicialMeses,
                'PRÓRROGAS': prorrogas,
                'INICIO - FIN PRÓRROGA': inicioFinProrroga,
                'FECHA MÁXIMA PRÓRROGA': fechaMaximaProrroga,
                'SUSPENSIONES': suspensiones,
                'FECHA INICIO DE SUSPENSIÓN': fechaInicioSusp,
                'FECHA FIN DE SUSPENSIÓN': fechaFinSusp,
                'FECHA DE REANUDACIÓN / NUEVA FECHA DE TERMINACIÓN (NFT)': fechaReanudacionNFT,
                'NUEVA FECHA DE TERMINACION': fechaReanudacionNFT,
                'FECHA FIN ': fechaFin,
                'FECHA ACTA DE TERMINACIÓN': fechaActaTerminacion,
                'FECHA DE LIQUIDACIÓN': fechaLiquidacion,
                'OBSERVACIONES  TÉCNICAS': obsTecnicas,
                'OBSERVACIONES ADMINISTRATIVAS, JURIDICAS Y FINANCIERAS': obsAdminJurFin,
                'OBSERVACIONES REGALÍAS': obsRegalias,
                'OBSERVACIONES AMBIENTALES': obsAmbientales,
                'OBSERVACIONES SOCIALES': obsSociales,
                'OBSERVACIONES PREDIALES': obsPrediales,
                'ACTIVIDADES EN EJECUCIÓN': actividadesEjecucion,
                'REVISIÓN DE PLAZO': revisionPlazo,
                'SEMAFORO': semaforo,
                'RESUMEN VIGENCIA': resumenVigencia,
                'RESUMEN FIN': resumenFin,
                'INDICADOR': indicador,
                'DERIVADO DE': derivadoDe,
                'ES_DERIVADO': derivadoDe ? 'SÍ' : 'NO',
                'TIENE DERIVADOS (SHEET)': tieneDerivadosSheet,
                'OBSERVACIÓN DERIVADO': obsDerivado
            });
        }).filter(Boolean);

        window.enlazarDerivados(parsedRows);
        window.rawData = parsedRows;
        window.baseExcelData = JSON.parse(JSON.stringify(parsedRows));
        window.filteredData = [...window.rawData];
        if (typeof filteredData !== 'undefined') {
            filteredData = window.filteredData;
            rawData = window.rawData;
        }

        console.info(`[DDF] ${window.rawData.length} contratos válidos procesados correctamente.`);

        // Ocultar loader y mostrar layout
        const loader = document.getElementById('dashboard-loader');
        if (loader) loader.style.display = 'none';
        const appLayout = document.getElementById('app-layout');
        if (appLayout) appLayout.style.display = 'flex';
        const mainContent = document.getElementById('main-content');
        if (mainContent) mainContent.style.display = 'block';

        const today = new Date();
        const fechaEl = document.getElementById('fecha-actualizacion');
        if (fechaEl) {
            fechaEl.textContent = today.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
        }

        // Inicializar pestañas y componentes
        window.applyFilters();
        window.initMantenimientosTab();
        window.initEstabilizacionTab();
    };

    // ==============================================================================================
    // 2. FILTROS DEL RESUMEN EJECUTIVO (9 FILTROS OBLIGATORIOS)
    // ==============================================================================================
    window.updateFilterOptions = function () {
        const getSelectValuesSafe = (id) => {
            const el = document.getElementById(id);
            if (!el) return [];
            return Array.from(el.selectedOptions || []).map(o => o.value).filter(v => v !== '' && v !== 'todos' && v !== 'TODOS');
        };

        const currentSearch = (document.getElementById('filter-search')?.value || '').toLowerCase().trim();
        const curTipo = getSelectValuesSafe('filter-tipo-contrato');
        const curFuente = getSelectValuesSafe('filter-fuente-financiacion');
        const curContrato = getSelectValuesSafe('filter-contrato-num');
        const curMunicipio = getSelectValuesSafe('filter-municipio');
        const curSubregion = getSelectValuesSafe('filter-subregion');
        const curEstado = getSelectValuesSafe('filter-estado');
        const curClasificacion = getSelectValuesSafe('filter-clasificacion');
        const curVigencia = getSelectValuesSafe('filter-vigencia');
        const curSupervisor = getSelectValuesSafe('filter-supervisor');

        if ((!window.rawData || window.rawData.length === 0) && typeof window.DDF_BUNDLED_DATA !== 'undefined' && Array.isArray(window.DDF_BUNDLED_DATA) && window.DDF_BUNDLED_DATA.length > 0) {
            window.rawData = JSON.parse(JSON.stringify(window.DDF_BUNDLED_DATA));
            window.baseExcelData = JSON.parse(JSON.stringify(window.rawData));
        }

        const getValid = (field, excludeField) => {
            const validRows = (window.rawData || []).filter(row => {
                const rowStr = Object.values(row).map(v => String(v || '').toLowerCase()).join(' ');
                const matchSearch = !currentSearch || rowStr.includes(currentSearch);
                const matchTipo = excludeField === 'TIPO DE CONTRATO' ? true : (curTipo.length === 0 || curTipo.some(t => String(row['TIPO DE CONTRATO'] || '').trim().toUpperCase() === t.toUpperCase()));
                const matchFuente = excludeField === 'FUENTE DE FINANCIACIÓN' ? true : (curFuente.length === 0 || curFuente.some(f => String(row['FUENTE DE FINANCIACIÓN'] || '').toUpperCase().includes(f.toUpperCase())));
                const matchContrato = excludeField === 'N° CONTRATO' ? true : (curContrato.length === 0 || curContrato.some(c => String(row['N° CONTRATO'] || row['CONVENIO'] || row['NUMERO_CONTRATO'] || '').trim() === c.trim()));
                const matchMun = excludeField === 'MUNICIPIO' ? true : (curMunicipio.length === 0 || curMunicipio.some(m => String(row['MUNICIPIO'] || '').toUpperCase().includes(m.toUpperCase())));
                const matchSub = excludeField === 'SUBREGION' ? true : (curSubregion.length === 0 || curSubregion.some(s => String(row['SUBREGION'] || row['SUBREGIÓN'] || '').toUpperCase().includes(s.toUpperCase())));
                const matchEst = excludeField === 'ESTADO' ? true : (curEstado.length === 0 || curEstado.some(e => String(row['ESTADO'] || row['ESTADO CONVENIO'] || '').trim().toUpperCase() === e.toUpperCase()));
                const matchClas = excludeField === 'CLASIFICACIÓN' ? true : (curClasificacion.length === 0 || curClasificacion.some(c => String(row['CLASIFICACIÓN'] || row['CLASIFICACION'] || '').trim().toUpperCase() === c.toUpperCase()));
                const matchVig = excludeField === 'VIGENCIA' ? true : (curVigencia.length === 0 || curVigencia.some(v => String(row['VIGENCIA'] || '').trim() === v.trim()));
                const matchSup = excludeField === 'SUPERVISOR' ? true : (curSupervisor.length === 0 || curSupervisor.some(s => String(row['SUPERVISOR'] || '').trim().toUpperCase() === s.toUpperCase()));

                return matchSearch && matchTipo && matchFuente && matchContrato && matchMun && matchSub && matchEst && matchClas && matchVig && matchSup;
            });

            if (field === 'MUNICIPIO') {
                const munis = [];
                validRows.forEach(r => {
                    const mRaw = String(r['MUNICIPIO'] || '');
                    mRaw.split(/[\n,]/).forEach(m => {
                        const cleanM = m.trim().toUpperCase();
                        if (cleanM && cleanM !== 'N/A') munis.push(cleanM);
                    });
                });
                return [...new Set(munis)].sort();
            }
            if (field === 'SUBREGION') {
                return [...new Set(validRows.map(r => String(r['SUBREGION'] || r['SUBREGIÓN'] || '').trim().toUpperCase()).filter(Boolean))].sort();
            }
            if (field === 'FUENTE DE FINANCIACIÓN') {
                const fuentes = [];
                validRows.forEach(r => {
                    const fRaw = String(r['FUENTE DE FINANCIACIÓN'] || '');
                    fRaw.split(/[\n,]/).forEach(f => {
                        const cleanF = f.trim().toUpperCase();
                        if (cleanF) fuentes.push(cleanF);
                    });
                });
                return [...new Set(fuentes)].sort();
            }
            if (field === 'N° CONTRATO') {
                return [...new Set(validRows.map(r => String(r['N° CONTRATO'] || r['CONVENIO'] || r['NUMERO_CONTRATO'] || '').trim()).filter(Boolean))].sort();
            }
            if (field === 'ESTADO') {
                return [...new Set(validRows.map(r => String(r['ESTADO'] || r['ESTADO CONVENIO'] || '').trim().toUpperCase()).filter(Boolean))].sort();
            }
            if (field === 'CLASIFICACIÓN') {
                return [...new Set(validRows.map(r => String(r['CLASIFICACIÓN'] || r['CLASIFICACION'] || '').trim().toUpperCase()).filter(Boolean))].sort();
            }

            return [...new Set(validRows.map(r => String(r[field] || '').trim()).filter(Boolean))].sort();
        };

        const updSelect = (id, options, currentVals, placeholder) => {
            const sel = document.getElementById(id);
            if (!sel) return;
            const validSelections = currentVals.filter(v => options.includes(v));

            const existingOpts = Array.from(sel.options).map(o => o.value).filter(v => v !== '' && v !== 'todos' && v !== 'TODOS');
            const hasChanged = existingOpts.length !== options.length || options.some((opt, idx) => opt !== existingOpts[idx]);

            if (hasChanged || sel.options.length === 0) {
                sel.innerHTML = '<option value="">Todos</option>' + options.map(opt => {
                    const isSelected = validSelections.includes(opt) ? 'selected' : '';
                    return `<option value="${opt}" ${isSelected}>${opt}</option>`;
                }).join('');
            } else {
                Array.from(sel.options).forEach(opt => {
                    opt.selected = validSelections.includes(opt.value);
                });
            }

            if (typeof sel.rebuildCustomDropdown === 'function') {
                sel.rebuildCustomDropdown();
            } else if (typeof initSearchableDropdown === 'function') {
                initSearchableDropdown(id, placeholder || 'Seleccionar...');
            }
        };

        updSelect('filter-tipo-contrato', getValid('TIPO DE CONTRATO', 'TIPO DE CONTRATO'), curTipo, 'Seleccionar Tipo...');
        updSelect('filter-fuente-financiacion', getValid('FUENTE DE FINANCIACIÓN', 'FUENTE DE FINANCIACIÓN'), curFuente, 'Seleccionar Fuente...');
        updSelect('filter-contrato-num', getValid('N° CONTRATO', 'N° CONTRATO'), curContrato, 'Seleccionar N° Contrato...');
        updSelect('filter-municipio', getValid('MUNICIPIO', 'MUNICIPIO'), curMunicipio, 'Seleccionar Municipio...');
        updSelect('filter-subregion', getValid('SUBREGION', 'SUBREGION'), curSubregion, 'Seleccionar Subregión...');
        updSelect('filter-estado', getValid('ESTADO', 'ESTADO'), curEstado, 'Seleccionar Estado...');
        updSelect('filter-clasificacion', getValid('CLASIFICACIÓN', 'CLASIFICACIÓN'), curClasificacion, 'Seleccionar Clasificación...');
        updSelect('filter-vigencia', getValid('VIGENCIA', 'VIGENCIA').reverse(), curVigencia, 'Seleccionar Vigencia...');
        updSelect('filter-supervisor', getValid('SUPERVISOR', 'SUPERVISOR'), curSupervisor, 'Seleccionar Supervisor...');
    };

    window.applyFilters = function () {
        if ((!window.rawData || window.rawData.length === 0) && typeof window.DDF_BUNDLED_DATA !== 'undefined' && Array.isArray(window.DDF_BUNDLED_DATA) && window.DDF_BUNDLED_DATA.length > 0) {
            window.rawData = JSON.parse(JSON.stringify(window.DDF_BUNDLED_DATA));
            window.baseExcelData = JSON.parse(JSON.stringify(window.rawData));
        }
        const getSelectValuesSafe = (id) => {
            const el = document.getElementById(id);
            if (!el) return [];
            return Array.from(el.selectedOptions || []).map(o => o.value).filter(v => v !== '' && v !== 'todos' && v !== 'TODOS');
        };

        const search = (document.getElementById('filter-search')?.value || '').toLowerCase().trim();
        const tipoContrato = getSelectValuesSafe('filter-tipo-contrato');
        const fuenteFinanciacion = getSelectValuesSafe('filter-fuente-financiacion');
        const contratoNum = getSelectValuesSafe('filter-contrato-num');
        const municipio = getSelectValuesSafe('filter-municipio');
        const subregion = getSelectValuesSafe('filter-subregion');
        const estado = getSelectValuesSafe('filter-estado');
        const clasificacion = getSelectValuesSafe('filter-clasificacion');
        const vigencia = getSelectValuesSafe('filter-vigencia');
        const supervisor = getSelectValuesSafe('filter-supervisor');

        const activeCount = [
            search !== '',
            tipoContrato.length > 0,
            fuenteFinanciacion.length > 0,
            contratoNum.length > 0,
            municipio.length > 0,
            subregion.length > 0,
            estado.length > 0,
            clasificacion.length > 0,
            vigencia.length > 0,
            supervisor.length > 0,
            (typeof window.getDerivadoMode === 'function' && window.getDerivadoMode() !== 'principales')
        ].filter(Boolean).length;

        const badge = document.getElementById('active-filters-badge');
        if (badge) {
            if (activeCount > 0) {
                badge.textContent = `${activeCount} activo${activeCount > 1 ? 's' : ''}`;
                badge.classList.remove('hidden');
            } else {
                badge.classList.add('hidden');
            }
        }

        const pill = document.getElementById('active-filters-pill');
        if (pill) {
            if (activeCount > 0) {
                pill.textContent = activeCount;
                pill.classList.remove('hidden');
            } else {
                pill.classList.add('hidden');
            }
        }

        window.filteredData = (window.rawData || []).filter(row => {
            const rowStr = Object.values(row).map(v => String(v || '').toLowerCase()).join(' ');
            const matchSearch = !search || rowStr.includes(search);
            const matchTipo = tipoContrato.length === 0 || tipoContrato.some(t => String(row['TIPO DE CONTRATO'] || '').trim().toUpperCase() === t.toUpperCase());
            const matchFuente = fuenteFinanciacion.length === 0 || fuenteFinanciacion.some(f => String(row['FUENTE DE FINANCIACIÓN'] || '').toUpperCase().includes(f.toUpperCase()));
            const matchContrato = contratoNum.length === 0 || contratoNum.some(c => String(row['N° CONTRATO'] || row['CONVENIO'] || row['NUMERO_CONTRATO'] || '').trim() === c.trim());
            const matchMun = municipio.length === 0 || municipio.some(m => String(row['MUNICIPIO'] || '').toUpperCase().includes(m.toUpperCase()));
            const matchSub = subregion.length === 0 || subregion.some(s => String(row['SUBREGION'] || row['SUBREGIÓN'] || '').toUpperCase().includes(s.toUpperCase()));
            const matchEstado = estado.length === 0 || estado.some(e => String(row['ESTADO'] || row['ESTADO CONVENIO'] || '').trim().toUpperCase() === e.toUpperCase());
            const matchClas = clasificacion.length === 0 || clasificacion.some(c => String(row['CLASIFICACIÓN'] || row['CLASIFICACION'] || '').trim().toUpperCase() === c.toUpperCase());
            const matchVig = vigencia.length === 0 || vigencia.some(v => String(row['VIGENCIA'] || '').trim() === v.trim());
            const matchSup = supervisor.length === 0 || supervisor.some(s => String(row['SUPERVISOR'] || '').trim().toUpperCase() === s.toUpperCase());
            const matchDeriv = (typeof window.matchDerivadoMode === 'function') ? window.matchDerivadoMode(row, contratoNum) : true;

            return matchSearch && matchTipo && matchFuente && matchContrato && matchMun && matchSub && matchEstado && matchClas && matchVig && matchSup && matchDeriv;
        });

        if (typeof filteredData !== 'undefined') {
            filteredData = window.filteredData;
            rawData = window.rawData;
        }

        window.updateFilterOptions();
        if (typeof currentPage !== 'undefined') currentPage = 1;
        if (typeof window.updateKPIs === 'function') window.updateKPIs();
        else if (typeof updateKPIs === 'function') updateKPIs();
        if (typeof window.renderTable === 'function') window.renderTable();
        else if (typeof renderTable === 'function') renderTable();
        if (typeof window.updateCharts === 'function') window.updateCharts();
        if (typeof window.updateTerritorialCharts === 'function') window.updateTerritorialCharts();
        if (typeof window.updateSyntheticMap === 'function') window.updateSyntheticMap();
        if (typeof renderAlerts === 'function') renderAlerts();

        // Control de Summary Card cuando se filtra por un solo contrato
        const summaryCard = document.getElementById('summary-card-container');
        if (contratoNum.length === 1 && window.filteredData.length > 0) {
            const selected = window.filteredData[0];
            if (typeof window.renderSummaryCardContent === 'function') {
                window.renderSummaryCardContent(selected);
            }
        } else if (summaryCard && contratoNum.length === 0) {
            summaryCard.classList.add('hidden');
        }
    };

    window.resetFilters = function () {
        window.isResettingFilters = true;
        const filterIds = [
            'filter-search', 'filter-tipo-contrato', 'filter-fuente-financiacion',
            'filter-contrato-num', 'filter-municipio', 'filter-subregion',
            'filter-estado', 'filter-clasificacion', 'filter-vigencia', 'filter-supervisor', 'filter-derivados'
        ];
        filterIds.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                if (el.tagName === 'SELECT') {
                    Array.from(el.options).forEach(o => o.selected = false);
                    if (el.options[0]) el.options[0].selected = true;
                    if (typeof el.rebuildCustomDropdown === 'function') {
                        el.rebuildCustomDropdown();
                    }
                } else {
                    el.value = '';
                }
                el.dispatchEvent(new Event('change'));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }
        });
        window.isResettingFilters = false;
        window.applyFilters();
    };

    window.bindExecutiveFilterListeners = function () {
        const filterIds = [
            'filter-search', 'filter-tipo-contrato', 'filter-fuente-financiacion',
            'filter-contrato-num', 'filter-municipio', 'filter-subregion',
            'filter-estado', 'filter-clasificacion', 'filter-vigencia', 'filter-supervisor', 'filter-derivados'
        ];

        filterIds.forEach(id => {
            const el = document.getElementById(id);
            if (el && !el.dataset.filterListenerBound) {
                el.dataset.filterListenerBound = "true";
                el.addEventListener('change', () => {
                    if (!window.isResettingFilters) {
                        window.applyFilters();
                    }
                });
                if (id === 'filter-search') {
                    el.addEventListener('input', () => {
                        if (!window.isResettingFilters) {
                            window.applyFilters();
                        }
                    });
                }
            }
        });

        const resetBtn = document.getElementById('btn-reset-filters');
        if (resetBtn && !resetBtn.dataset.listenerBound) {
            resetBtn.dataset.listenerBound = "true";
            resetBtn.addEventListener('click', (e) => {
                e.preventDefault();
                window.resetFilters();
            });
        }
    };

    // ==============================================================================================
    // 3. ACTUALIZACIÓN DE INDICADORES (EXCLUSIVAMENTE LOS 4 ESTABLECIDOS)
    // ==============================================================================================
    window.planYearFilter = window.planYearFilter || 'todos';
    window.planMetric = window.planMetric || 'ejecutado';
    window.planAnualFilter = window.planAnualFilter || 'todos';

    window.setPlanYearFilter = function (val) {
        window.planYearFilter = val;
        const sel = document.getElementById('select-plan-year');
        if (sel && sel.value !== val) sel.value = val;
        window.renderPlanTab();
    };

    window.setPlanMetric = function (val) {
        window.planMetric = val;
        const btnContratado = document.getElementById('btn-plan-metric-contratado');
        const btnEjecutado = document.getElementById('btn-plan-metric-ejecutado');
        if (btnContratado && btnEjecutado) {
            if (val === 'contratado') {
                btnContratado.classList.add('active');
                btnEjecutado.classList.remove('active');
            } else {
                btnEjecutado.classList.add('active');
                btnContratado.classList.remove('active');
            }
        }
        window.renderPlanTab();
    };

    window.setPlanAnualFilter = function (val) {
        window.planAnualFilter = val;
        const sel = document.getElementById('select-anual-indicador');
        if (sel && sel.value !== val) sel.value = val;
        if (typeof window.renderPlanCharts === 'function') {
            window.renderPlanCharts();
        }
    };

    window.renderPlanTab = function () {
        const indContainer = document.getElementById('plan-indicadores-container');
        if (!indContainer) return;

        if ((!window.rawData || window.rawData.length === 0) && window.DDF_BUNDLED_DATA) {
            window.rawData = JSON.parse(JSON.stringify(window.DDF_BUNDLED_DATA));
        }

        indContainer.innerHTML = '';

        const yearFilter = (document.getElementById('select-plan-year')?.value) || window.planYearFilter || 'todos';
        window.planYearFilter = yearFilter;
        const metricType = window.planMetric || 'ejecutado';

        const indKeys = Object.keys(window.indicadoresEstrategicos);
        let totalGeneralKm = 0;
        let totalGeneralEjecutadoKm = 0;
        let totalGeneralInversion = 0;
        let totalGeneralMeta = 0;
        let totalGeneralComparado = 0;

        let cumplidas = 0, proceso = 0, riesgo = 0;
        let sumPctCumplimiento = 0;

        indKeys.forEach(key => {
            const cfg = window.indicadoresEstrategicos[key];
            const meta = (cfg.metas[yearFilter] !== undefined ? cfg.metas[yearFilter] : cfg.metas.todos) || 0;
            totalGeneralMeta += meta;

            // Filtrar registros que pertenecen a este indicador
            const allMatchingRows = window.rawData.filter(r => {
                const valKm = window.parseNumClean(r[cfg.col]);
                const indStr = String(r['INDICADOR'] || '').toUpperCase();
                return valKm > 0 || indStr.includes(key);
            });

            // Si hay filtro por año específico (2024, 2025, 2026, 2027), filtrar los registros correspondientes
            const matchingRows = yearFilter === 'todos' ? allMatchingRows : allMatchingRows.filter(r => {
                const vig = String(r['VIGENCIA'] || '').replace('.0', '').trim();
                const fIni = String(r['FECHA INICIO'] || '');
                const fFin = String(r['FECHA TERMINACIÓN'] || r['FECHA TERMINACION'] || '');
                return vig === yearFilter || fIni.includes(yearFilter) || fFin.includes(yearFilter);
            });

            // Cantidades
            let sumKm = 0;
            let sumEjecKm = 0;
            let sumInversion = 0;

            matchingRows.forEach(r => {
                let rowKm = window.parseNumClean(r[cfg.col]);
                if (rowKm === 0 && window.parseNumClean(r['ALCANCE (KM)']) > 0) {
                    rowKm = window.parseNumClean(r['ALCANCE (KM)']);
                }
                sumKm += rowKm;

                // Ejecución física
                const fisPct = (window.parseNumClean(r['EJECUCIÓN FÍSICA']) || 0) / 100;
                let rowEjec = window.parseNumClean(r['ALCANCE EJECUTADO (KM)']);
                if (rowEjec === 0 && fisPct > 0) {
                    rowEjec = rowKm * fisPct;
                }
                sumEjecKm += rowEjec;

                // Inversión: si el contrato tiene múltiples indicadores, distribuir proporcionalmente
                const valContrato = window.parseNumClean(r['VALOR TOTAL '] || r['VALOR TOTAL']);
                const totalKmEnFila = (window.parseNumClean(r['MEJORADA (S)']) +
                    window.parseNumClean(r['MANTENIDA (S)']) +
                    window.parseNumClean(r['MEJORADA (T)']) +
                    window.parseNumClean(r['MANTENIDA (T)'])) || rowKm || 1;

                const factor = rowKm > 0 ? (rowKm / totalKmEnFila) : 1;
                sumInversion += (valContrato * factor);
            });

            // Avance evaluado contra la Meta (según métrica contratada o ejecutada)
            const valorComparado = metricType === 'contratado' ? sumKm : sumEjecKm;
            const pctCumplimiento = meta > 0 ? (valorComparado / meta) * 100 : 0;
            sumPctCumplimiento += pctCumplimiento;

            if (pctCumplimiento >= 80) cumplidas++;
            else if (pctCumplimiento >= 50) proceso++;
            else riesgo++;

            totalGeneralKm += sumKm;
            totalGeneralEjecutadoKm += sumEjecKm;
            totalGeneralComparado += valorComparado;
            totalGeneralInversion += sumInversion;

            // Crear Card Visual Institucional
            // Determinar color de semáforo de cumplimiento
            let statusBg = '#ECFDF5', statusColor = '#059669', statusBorder = '#A7F3D0';
            if (pctCumplimiento < 50) {
                statusBg = '#FEF2F2'; statusColor = '#DC2626'; statusBorder = '#FECACA';
            } else if (pctCumplimiento < 80) {
                statusBg = '#FFFBEB'; statusColor = '#D97706'; statusBorder = '#FDE68A';
            }

            // Crear Card Visual Institucional con Desglose de Metas Oficiales
            const card = document.createElement('div');
            card.className = 'bg-white rounded-2xl p-5 flex flex-col justify-between transition-all hover:shadow-lg cursor-pointer border';
            card.style.borderColor = cfg.border;
            card.style.boxShadow = '0 4px 16px rgba(15,23,42,0.05)';
            card.setAttribute('onclick', `openIndicadorDetailModal('${key}', '${yearFilter}')`);

            const labelYearText = yearFilter === 'todos' ? 'Meta Cuatrienio' : `Meta ${yearFilter}`;

            card.innerHTML = `
                <div>
                    <div class="flex items-start justify-between gap-3 mb-3">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-xl flex items-center justify-center text-base shrink-0 shadow-sm" style="background:${cfg.bgLight};color:${cfg.color};border:1.5px solid ${cfg.border};">
                                <i class="fa-solid ${cfg.icon}"></i>
                            </div>
                            <div>
                                <h4 class="text-xs font-black text-slate-900 uppercase tracking-tight leading-snug">${cfg.label}</h4>
                                <span class="text-[10px] font-bold text-slate-400">${matchingRows.length} contratos asignados</span>
                            </div>
                        </div>
                        <span class="text-xs font-black px-2.5 py-1 rounded-full shrink-0 border" style="background:${statusBg};color:${statusColor};border-color:${statusBorder};">
                            ${pctCumplimiento.toFixed(1)}%
                        </span>
                    </div>

                    <!-- Meta Oficial y Comparación -->
                    <div class="bg-slate-50/80 rounded-xl p-3 border border-slate-100 mb-3 space-y-1.5">
                        <div class="flex justify-between items-baseline">
                            <span class="text-[10px] font-black text-slate-500 uppercase">${labelYearText}:</span>
                            <span class="text-sm font-black text-slate-900">${meta.toLocaleString('es-CO')} km</span>
                        </div>
                        <div class="flex justify-between items-baseline">
                            <span class="text-[10px] font-bold text-slate-500 uppercase">${metricType === 'contratado' ? 'Longitud Contratada:' : 'Longitud Ejecutada:'}</span>
                            <span class="text-xs font-black" style="color:${cfg.color};">${valorComparado.toFixed(2)} km</span>
                        </div>
                        <div class="flex justify-between items-baseline text-[9.5px]">
                            <span class="font-bold text-slate-400 uppercase">Faltante a la Meta:</span>
                            <span class="font-bold text-slate-600">${Math.max(0, meta - valorComparado).toFixed(2)} km</span>
                        </div>
                    </div>

                    <!-- Métricas Físicas y Financieras -->
                    <div class="space-y-1.5 px-1">
                        <div class="flex justify-between items-baseline">
                            <span class="text-[10px] font-bold text-slate-400 uppercase">Longitud Contratada:</span>
                            <span class="text-xs font-bold text-slate-800">${window.formatKm(sumKm)}</span>
                        </div>
                        <div class="flex justify-between items-baseline">
                            <span class="text-[10px] font-bold text-slate-400 uppercase">Ejecución Física Real:</span>
                            <span class="text-xs font-bold text-emerald-700">${window.formatKm(sumEjecKm)} (${sumKm > 0 ? ((sumEjecKm / sumKm) * 100).toFixed(1) : 0}%)</span>
                        </div>
                        <div class="flex justify-between items-baseline">
                            <span class="text-[10px] font-bold text-slate-400 uppercase">Inversión Asignada:</span>
                            <span class="text-xs font-bold text-slate-700">${window.formatCOP(sumInversion)}</span>
                        </div>
                    </div>

                    <!-- Barra de Progreso hacia la Meta -->
                    <div class="w-full bg-slate-100 rounded-full h-2.5 mt-3 overflow-hidden border border-slate-200">
                        <div class="h-full rounded-full transition-all duration-700" style="width:${Math.min(100, pctCumplimiento)}%;background:${cfg.color};"></div>
                    </div>

                    <!-- Desglose de Metas Anuales Oficiales (2024-2027 y Cuatrienio) -->
                    <div class="mt-4 pt-3 border-t border-slate-100">
                        <div class="text-[9.5px] font-black text-slate-500 uppercase tracking-wider mb-2 flex items-center justify-between">
                            <span>Metas por Año (km)</span>
                            <span class="text-[8.5px] font-bold text-slate-400">Cuatrienio: ${cfg.metas.todos.toLocaleString('es-CO')} km</span>
                        </div>
                        <div class="grid grid-cols-4 gap-1.5 text-center">
                            <div class="p-1.5 rounded-lg border text-center transition-all ${yearFilter === '2024' ? 'bg-emerald-50 border-emerald-400 font-black shadow-xs' : 'bg-slate-50/70 border-slate-100'}">
                                <div class="text-[8px] font-bold uppercase ${yearFilter === '2024' ? 'text-emerald-700' : 'text-slate-400'}">2024</div>
                                <div class="text-[10.5px] font-black ${yearFilter === '2024' ? 'text-emerald-800' : 'text-slate-700'}">${cfg.metas["2024"].toLocaleString('es-CO')}</div>
                            </div>
                            <div class="p-1.5 rounded-lg border text-center transition-all ${yearFilter === '2025' ? 'bg-emerald-50 border-emerald-400 font-black shadow-xs' : 'bg-slate-50/70 border-slate-100'}">
                                <div class="text-[8px] font-bold uppercase ${yearFilter === '2025' ? 'text-emerald-700' : 'text-slate-400'}">2025</div>
                                <div class="text-[10.5px] font-black ${yearFilter === '2025' ? 'text-emerald-800' : 'text-slate-700'}">${cfg.metas["2025"].toLocaleString('es-CO')}</div>
                            </div>
                            <div class="p-1.5 rounded-lg border text-center transition-all ${yearFilter === '2026' ? 'bg-emerald-50 border-emerald-400 font-black shadow-xs' : 'bg-slate-50/70 border-slate-100'}">
                                <div class="text-[8px] font-bold uppercase ${yearFilter === '2026' ? 'text-emerald-700' : 'text-slate-400'}">2026</div>
                                <div class="text-[10.5px] font-black ${yearFilter === '2026' ? 'text-emerald-800' : 'text-slate-700'}">${cfg.metas["2026"].toLocaleString('es-CO')}</div>
                            </div>
                            <div class="p-1.5 rounded-lg border text-center transition-all ${yearFilter === '2027' ? 'bg-emerald-50 border-emerald-400 font-black shadow-xs' : 'bg-slate-50/70 border-slate-100'}">
                                <div class="text-[8px] font-bold uppercase ${yearFilter === '2027' ? 'text-emerald-700' : 'text-slate-400'}">2027</div>
                                <div class="text-[10.5px] font-black ${yearFilter === '2027' ? 'text-emerald-800' : 'text-slate-700'}">${cfg.metas["2027"].toLocaleString('es-CO')}</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold" style="color:${cfg.color};">
                    <span>Consultar contratos (${matchingRows.length})</span>
                    <i class="fa-solid fa-arrow-right text-[10px]"></i>
                </div>
            `;
            indContainer.appendChild(card);
        });

        // Actualizar KPIs globales del plan
        const pctGlobal = totalGeneralKm > 0 ? (totalGeneralEjecutadoKm / totalGeneralKm) * 100 : 0;
        const pctPromedioGlobal = indKeys.length > 0 ? (sumPctCumplimiento / indKeys.length) : 0;
        const elProm = document.getElementById('kpi-plan-promedio');
        if (elProm) elProm.textContent = `${pctGlobal.toFixed(1)}%`;
        if (elProm) elProm.textContent = `${pctPromedioGlobal.toFixed(1)}%`;
        const elBar = document.getElementById('kpi-plan-promedio-bar');
        if (elBar) elBar.style.width = `${pctGlobal}%`;
        if (elBar) elBar.style.width = `${Math.min(100, pctPromedioGlobal)}%`;

        const elCum = document.getElementById('kpi-plan-cumplidas');
        if (elCum) elCum.textContent = cumplidas;
        const elProc = document.getElementById('kpi-plan-proceso');
        if (elProc) elProc.textContent = proceso;
        const elRies = document.getElementById('kpi-plan-riesgo');
        if (elRies) elRies.textContent = riesgo;

        // Diagnóstico visual de campos INDICADOR
        const debugEl = document.getElementById('plan-debug-indicadores');
        if (debugEl && window.rawData) {
            const valoresIndicador = [...new Set(window.rawData.map(r => String(r['INDICADOR'] || '').trim()).filter(Boolean))];
            debugEl.innerHTML = valoresIndicador.map(v => {
                const mapped = typeof normalizarIndicador === 'function' ? normalizarIndicador(v) : '';
                const ok = mapped !== '';
                return `<span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full border ${ok ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-red-50 text-red-700 border-red-300'}">
                    <i class="fa-solid ${ok ? 'fa-check' : 'fa-xmark'}"></i>
                    ${v}
                    ${ok ? `<span class="font-normal opacity-70">→ ${mapped}</span>` : '<span class="font-normal opacity-70">(no reconocido)</span>'}
                </span>`;
            }).join('');
        }

        // Actualizar Gráficos de Metas con los 4 indicadores y anualidades
        window.renderPlanCharts();
    };

    // ==============================================================================================
    // 3.1 GRÁFICOS DE LA PESTAÑA INDICADORES (METAS Y ANUALIDADES)
    // ==============================================================================================
    window.renderPlanCharts = function () {
        if ((!window.rawData || window.rawData.length === 0) && window.DDF_BUNDLED_DATA) {
            window.rawData = JSON.parse(JSON.stringify(window.DDF_BUNDLED_DATA));
        }
        const yearFilter = (document.getElementById('select-plan-year')?.value) || window.planYearFilter || 'todos';
        const metricType = window.planMetric || 'ejecutado';
        const indKeys = Object.keys(window.indicadoresEstrategicos);

        // -------------------------------------------------------------
        // 1. GRÁFICO 1: % DE CUMPLIMIENTO POR INDICADOR
        // -------------------------------------------------------------
        const ctxMetas = document.getElementById('chart-plan-metas');
        if (ctxMetas && typeof Chart !== 'undefined') {
            if (window.chartPlanMetasInstance) {
                window.chartPlanMetasInstance.destroy();
            }

            const labels = [];
            const dataValues = [];
            const bgColors = [];
            const metaValues = [];
            const actualValues = [];

            indKeys.forEach(k => {
                const cfg = window.indicadoresEstrategicos[k];
                const meta = (cfg.metas[yearFilter] !== undefined ? cfg.metas[yearFilter] : cfg.metas.todos) || 0;

                const allMatching = (window.rawData || []).filter(r => {
                    const valKm = window.parseNumClean(r[cfg.col]);
                    const indStr = String(r['INDICADOR'] || '').toUpperCase();
                    return valKm > 0 || indStr.includes(k);
                });

                const matchingRows = yearFilter === 'todos' ? allMatching : allMatching.filter(r => {
                    const vig = String(r['VIGENCIA'] || '').replace('.0', '').trim();
                    const fIni = String(r['FECHA INICIO'] || '');
                    const fFin = String(r['FECHA TERMINACIÓN'] || r['FECHA TERMINACION'] || '');
                    return vig === yearFilter || fIni.includes(yearFilter) || fFin.includes(yearFilter);
                });

                let sumKm = 0, sumEjec = 0;
                matchingRows.forEach(r => {
                    let rowKm = window.parseNumClean(r[cfg.col]) || window.parseNumClean(r['ALCANCE (KM)']);
                    sumKm += rowKm;
                    const fisPct = (window.parseNumClean(r['EJECUCIÓN FÍSICA']) || 0) / 100;
                    let rowEjec = window.parseNumClean(r['ALCANCE EJECUTADO (KM)']);
                    if (rowEjec === 0 && fisPct > 0) rowEjec = rowKm * fisPct;
                    sumEjec += rowEjec;
                });

                const valorComparado = metricType === 'contratado' ? sumKm : sumEjec;
                const pct = meta > 0 ? (valorComparado / meta) * 100 : 0;

                labels.push(cfg.label);
                dataValues.push(Number(pct.toFixed(1)));
                bgColors.push(cfg.color);
                metaValues.push(meta);
                actualValues.push(valorComparado);
            });

            window.chartPlanMetasInstance = new Chart(ctxMetas, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [{
                        label: '% Cumplimiento',
                        data: dataValues,
                        backgroundColor: bgColors,
                        borderRadius: 8
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true,
                            max: Math.max(100, Math.ceil(Math.max(...dataValues, 10) / 10) * 10),
                            ticks: { callback: v => v + '%' }
                        },
                        x: {
                            ticks: {
                                font: { size: 10, weight: 'bold' }
                            }
                        }
                    },
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                label: function (ctx) {
                                    const idx = ctx.dataIndex;
                                    return [
                                        ` % Cumplimiento: ${ctx.raw}%`,
                                        ` Avance: ${actualValues[idx].toFixed(2)} km`,
                                        ` Meta (${yearFilter === 'todos' ? 'Cuatrienio' : yearFilter}): ${metaValues[idx].toLocaleString('es-CO')} km`
                                    ];
                                }
                            }
                        }
                    }
                }
            });
        }

        // -------------------------------------------------------------
        // 2. GRÁFICO 2: METAS Y AVANCE POR AÑO (2024, 2025, 2026, 2027)
        // -------------------------------------------------------------
        const ctxAnual = document.getElementById('chart-plan-anual');
        if (ctxAnual && typeof Chart !== 'undefined') {
            if (window.chartPlanAnualInstance) {
                window.chartPlanAnualInstance.destroy();
            }

            const selIndKey = (document.getElementById('select-anual-indicador')?.value) || window.planAnualFilter || 'todos';
            const years = ['2024', '2025', '2026', '2027'];
            const metasAnuales = [0, 0, 0, 0];
            const avancesAnuales = [0, 0, 0, 0];

            years.forEach((yr, idx) => {
                indKeys.forEach(k => {
                    if (selIndKey !== 'todos' && selIndKey !== k) return;
                    const cfg = window.indicadoresEstrategicos[k];
                    metasAnuales[idx] += (cfg.metas[yr] || 0);

                    const matching = (window.rawData || []).filter(r => {
                        const valKm = window.parseNumClean(r[cfg.col]);
                        const indStr = String(r['INDICADOR'] || '').toUpperCase();
                        if (valKm <= 0 && !indStr.includes(k)) return false;
                        const vig = String(r['VIGENCIA'] || '').replace('.0', '').trim();
                        const fIni = String(r['FECHA INICIO'] || '');
                        const fFin = String(r['FECHA TERMINACIÓN'] || r['FECHA TERMINACION'] || '');
                        return vig === yr || fIni.includes(yr) || fFin.includes(yr);
                    });

                    matching.forEach(r => {
                        let rowKm = window.parseNumClean(r[cfg.col]) || window.parseNumClean(r['ALCANCE (KM)']);
                        if (metricType === 'contratado') {
                            avancesAnuales[idx] += rowKm;
                        } else {
                            const fisPct = (window.parseNumClean(r['EJECUCIÓN FÍSICA']) || 0) / 100;
                            let rowEjec = window.parseNumClean(r['ALCANCE EJECUTADO (KM)']);
                            if (rowEjec === 0 && fisPct > 0) rowEjec = rowKm * fisPct;
                            avancesAnuales[idx] += rowEjec;
                        }
                    });
                });
            });

            window.chartPlanAnualInstance = new Chart(ctxAnual, {
                type: 'bar',
                data: {
                    labels: ['2024', '2025', '2026', '2027 (Proy.)'],
                    datasets: [
                        {
                            label: 'Meta Programada (km)',
                            data: metasAnuales.map(v => Number(v.toFixed(2))),
                            backgroundColor: '#0F766E',
                            borderRadius: 6
                        },
                        {
                            label: metricType === 'contratado' ? 'Longitud Contratada (km)' : 'Longitud Ejecutada (km)',
                            data: avancesAnuales.map(v => Number(v.toFixed(2))),
                            backgroundColor: '#0284C7',
                            borderRadius: 6
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: { callback: v => v.toLocaleString('es-CO') + ' km' }
                        },
                        x: {
                            ticks: { font: { size: 10, weight: 'bold' } }
                        }
                    },
                    plugins: {
                        legend: { position: 'bottom', labels: { font: { size: 10, weight: 'bold' } } },
                        tooltip: {
                            callbacks: {
                                label: function (ctx) {
                                    return ` ${ctx.dataset.label}: ${Number(ctx.raw).toLocaleString('es-CO')} km`;
                                }
                            }
                        }
                    }
                }
            });
        }
    };

    // ==============================================================================================
    // 3.2 MODAL DE DETALLE DE CONTRATOS POR INDICADOR
    // ==============================================================================================
    window.openIndicadorDetailModal = function (indKey, initialYear) {
        const modal = document.getElementById('modal-indicador-detalle');
        if (!modal) return;

        if ((!window.rawData || window.rawData.length === 0) && window.DDF_BUNDLED_DATA) {
            window.rawData = JSON.parse(JSON.stringify(window.DDF_BUNDLED_DATA));
        }

        const cfg = window.indicadoresEstrategicos[indKey] || (window.indicadoresOcultos && window.indicadoresOcultos[indKey]) || window.indicadoresEstrategicos["VÍAS SECUNDARIAS MANTENIDAS"];
        window.currentModalIndKey = indKey;

        const yearFilter = initialYear || (document.getElementById('select-plan-year')?.value) || window.planYearFilter || 'todos';

        const titleEl = document.getElementById('modal-ind-title');
        if (titleEl) titleEl.textContent = cfg.label.toUpperCase();

        const badgeTipo = document.getElementById('modal-ind-badge-tipo');
        if (badgeTipo) badgeTipo.textContent = 'Métrica: km';

        const meta = (cfg.metas[yearFilter] !== undefined ? cfg.metas[yearFilter] : cfg.metas.todos) || 0;
        const badgeMeta = document.getElementById('modal-ind-badge-meta');
        if (badgeMeta) {
            badgeMeta.textContent = `Meta: ${meta.toLocaleString('es-CO')} km (${yearFilter === 'todos' ? 'Cuatrienio' : yearFilter})`;
            badgeMeta.style.background = cfg.bgLight;
            badgeMeta.style.color = cfg.color;
            badgeMeta.style.borderColor = cfg.border;
        }

        const badgeEl = document.getElementById('modal-ind-badge');
        if (badgeEl) {
            badgeEl.textContent = 'Indicador Oficial';
            badgeEl.style.background = cfg.bgLight;
            badgeEl.style.color = cfg.color;
        }

        const allMatching = (window.rawData || []).filter(r => {
            const valKm = window.parseNumClean(r[cfg.col]);
            const indStr = String(r['INDICADOR'] || '').toUpperCase();
            return valKm > 0 || indStr.includes(indKey);
        });

        const matchingRows = yearFilter === 'todos' ? allMatching : allMatching.filter(r => {
            const vig = String(r['VIGENCIA'] || '').replace('.0', '').trim();
            const fIni = String(r['FECHA INICIO'] || '');
            const fFin = String(r['FECHA TERMINACIÓN'] || r['FECHA TERMINACION'] || '');
            return vig === yearFilter || fIni.includes(yearFilter) || fFin.includes(yearFilter);
        });

        // Totales del modal
        let sumKm = 0;
        let sumEjec = 0;
        let sumInv = 0;
        const munisSet = new Set();

        matchingRows.forEach(r => {
            const k = (window.parseNumClean(r[cfg.col]) || window.parseNumClean(r['ALCANCE (KM)']));
            sumKm += k;
            const fisPct = (window.parseNumClean(r['EJECUCIÓN FÍSICA']) || 0) / 100;
            let rowEjec = window.parseNumClean(r['ALCANCE EJECUTADO (KM)']);
            if (rowEjec === 0 && fisPct > 0) rowEjec = k * fisPct;
            sumEjec += rowEjec;
            sumInv += window.parseNumClean(r['VALOR TOTAL '] || r['VALOR TOTAL']);
            if (r['MUNICIPIO']) munisSet.add(String(r['MUNICIPIO']).trim());
        });

        const pctCumplimiento = meta > 0 ? (sumEjec / meta) * 100 : 0;
        const badgeCumplimiento = document.getElementById('modal-ind-badge-cumplimiento');
        if (badgeCumplimiento) {
            badgeCumplimiento.textContent = `${pctCumplimiento.toFixed(1)}% Cumplido`;
        }

        const kpiConv = document.getElementById('modal-ind-kpi-convenios');
        if (kpiConv) kpiConv.textContent = matchingRows.length;
        const kpiMunis = document.getElementById('modal-ind-kpi-munis');
        if (kpiMunis) kpiMunis.textContent = `En ${munisSet.size} municipios`;

        const kpiAlcance = document.getElementById('modal-ind-kpi-alcance-total');
        if (kpiAlcance) kpiAlcance.textContent = window.formatKm(sumKm);
        const kpiAlcanceM = document.getElementById('modal-ind-kpi-alcance-m');
        if (kpiAlcanceM) kpiAlcanceM.textContent = `${Math.round(sumKm * 1000).toLocaleString('es-CO')} m contratados`;

        const kpiCuatrenio = document.getElementById('modal-ind-kpi-alcance-cuatrenio');
        if (kpiCuatrenio) kpiCuatrenio.textContent = window.formatKm(sumEjec);

        const kpiInv = document.getElementById('modal-ind-kpi-inversion');
        if (kpiInv) kpiInv.textContent = window.formatCOP(sumInv);
        const kpiRestante = document.getElementById('modal-ind-kpi-meta-restante');
        if (kpiRestante) kpiRestante.textContent = `Restante: ${Math.max(0, meta - sumEjec).toFixed(2)} km`;

        // Render tabla
        const tbody = document.getElementById('modal-ind-table-body');
        if (tbody) {
            tbody.innerHTML = matchingRows.map(r => `
                <tr class="hover:bg-slate-50 transition border-b border-slate-100">
                    <td class="px-4 py-3 font-black text-slate-900">${r['N° CONTRATO']}</td>
                    <td class="px-4 py-3">${r['MUNICIPIO'] || 'Sin dato'}</td>
                    <td class="px-4 py-3 font-semibold text-slate-600">${r['SUBREGION'] || '-'}</td>
                    <td class="px-4 py-3 font-bold text-emerald-700">${window.formatKm(window.parseNumClean(r[cfg.col]) || window.parseNumClean(r['ALCANCE (KM)']))}</td>
                    <td class="px-4 py-3 font-bold text-slate-800 text-right">${window.formatCOP(r['VALOR TOTAL'])}</td>
                    <td class="px-4 py-3 font-semibold text-slate-600">${(r['CONTRATISTA'] || '').slice(0, 30)}...</td>
                    <td class="px-4 py-3">
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${r['ESTADO'] === 'EN EJECUCIÓN' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
                            ${r['ESTADO']}
                        </span>
                    </td>
                    <td class="px-4 py-3 text-center">
                        <button onclick="generateProfessionalPDF(rawData.find(x => x['N° CONTRATO'] === '${r['N° CONTRATO']}'))" class="px-2.5 py-1 text-[11px] font-bold rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition border border-emerald-200">
                            <i class="fa-solid fa-file-pdf mr-1"></i> Ficha PDF
                        </button>
                    </td>
                </tr>
            `).join('');
        }

        const countEl = document.getElementById('modal-ind-table-count');
        if (countEl) countEl.textContent = `${matchingRows.length} contratos asignados`;

        modal.classList.remove('hidden');
    };

    // ==============================================================================================
    // 4. PESTAÑA ESPECIALIZADA: MANTENIMIENTOS SUBREGIONALES
    // ==============================================================================================
    window.mantenimientosMap = null;
    window.mantenimientosData = [];
    window.filteredMantenimientos = [];
    window.currentMantPage = 1;
    const rowsPerMantPage = 10;

    window.initMantenimientosTab = function () {
        window.mantenimientosData = window.rawData.filter(r => {
            const c = String(r['CLASIFICACIÓN'] || r['CLASIFICACION'] || '').trim().toUpperCase();
            return c === 'MANTENIMIENTOS SUBREGIONALES';
        });
        window.filteredMantenimientos = [...window.mantenimientosData];

        window.renderMantenimientosKPIs();
        window.updateMantenimientosFilterOptions();
        window.renderMantenimientosTable();
        window.initMantenimientosMap();

        // Enlazar eventos de filtros
        ['mant-filter-contrato', 'mant-filter-subregion', 'mant-filter-municipio', 'mant-filter-estado', 'mant-filter-vigencia', 'mant-filter-supervisor'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('change', window.applyMantenimientosFilters);
                if (typeof initSearchableDropdown === 'function') {
                    initSearchableDropdown(id, 'Seleccionar...');
                }
            }
        });

        const searchInput = document.getElementById('mant-table-search');
        if (searchInput) {
            searchInput.addEventListener('input', window.applyMantenimientosFilters);
        }

        const btnExport = document.getElementById('btn-export-mantenimientos-pdf');
        if (btnExport) {
            btnExport.onclick = () => window.exportSpecializedReport('Mantenimientos Subregionales', window.filteredMantenimientos);
        }
    };

    window.renderMantenimientosTab = function () {
        if (!window.mantenimientosData || window.mantenimientosData.length === 0) {
            window.initMantenimientosTab();
        } else {
            window.renderMantenimientosKPIs();
            window.renderMantenimientosTable();
            if (window.mantenimientosMap) {
                setTimeout(() => window.mantenimientosMap.resize(), 100);
                window.updateMantenimientosMap();
            } else {
                window.initMantenimientosMap();
            }
        }
    };

    window.renderMantenimientosKPIs = function () {
        const data = window.filteredMantenimientos;
        const total = data.length;
        const activos = data.filter(r => String(r['ESTADO'] || '').toUpperCase().includes('EJECUCI')).length;
        const liquidar = data.filter(r => String(r['ESTADO'] || '').toUpperCase().includes('LIQUIDAR')).length;

        let inversion = 0;
        let km = 0;
        const subregiones = new Set();

        data.forEach(r => {
            inversion += window.parseNumClean(r['VALOR TOTAL '] || r['VALOR TOTAL']);
            km += (window.parseNumClean(r['MANTENIDA (S)']) || window.parseNumClean(r['ALCANCE (KM)']));
            if (r['SUBREGION']) subregiones.add(r['SUBREGION']);
        });

        const elTot = document.getElementById('kpi-mant-total'); if (elTot) elTot.textContent = total;
        const elAct = document.getElementById('kpi-mant-activos'); if (elAct) elAct.textContent = activos;
        const elLiq = document.getElementById('kpi-mant-liquidar'); if (elLiq) elLiq.textContent = liquidar;
        const elInv = document.getElementById('kpi-mant-inversion'); if (elInv) elInv.textContent = window.formatCOP(inversion);
        const elKm = document.getElementById('kpi-mant-km'); if (elKm) elKm.textContent = window.formatKm(km);
        const elSub = document.getElementById('kpi-mant-subregiones'); if (elSub) elSub.textContent = `${subregiones.size} subregiones`;

        const badge = document.getElementById('mant-map-count-badge');
        if (badge) badge.textContent = `Mostrando ${total} contrato${total > 1 ? 's' : ''}`;
    };

    window.updateMantenimientosFilterOptions = function () {
        const getSelectValuesSafe = (id) => {
            const el = document.getElementById(id);
            if (!el) return [];
            return Array.from(el.selectedOptions || []).map(o => o.value).filter(v => v !== '' && v !== 'todos');
        };

        const curContrato = getSelectValuesSafe('mant-filter-contrato');
        const curSubregion = getSelectValuesSafe('mant-filter-subregion');
        const curMunicipio = getSelectValuesSafe('mant-filter-municipio');
        const curEstado = getSelectValuesSafe('mant-filter-estado');
        const curVigencia = getSelectValuesSafe('mant-filter-vigencia');
        const curSupervisor = getSelectValuesSafe('mant-filter-supervisor');

        const upd = (id, field, curVals) => {
            const sel = document.getElementById(id);
            if (!sel) return;
            const options = [...new Set(window.mantenimientosData.map(r => String(r[field] || '').trim()).filter(Boolean))].sort();
            const valid = curVals.filter(v => options.includes(v));

            sel.innerHTML = '<option value="">Todos</option>' + options.map(o => `<option value="${o}" ${valid.includes(o) ? 'selected' : ''}>${o}</option>`).join('');
            if (typeof initSearchableDropdown === 'function') {
                initSearchableDropdown(id, 'Seleccionar...');
            }
        };

        upd('mant-filter-contrato', 'N° CONTRATO', curContrato);
        upd('mant-filter-subregion', 'SUBREGION', curSubregion);
        upd('mant-filter-municipio', 'MUNICIPIO', curMunicipio);
        upd('mant-filter-estado', 'ESTADO', curEstado);
        upd('mant-filter-vigencia', 'VIGENCIA', curVigencia);
        upd('mant-filter-supervisor', 'SUPERVISOR', curSupervisor);
    };

    window.applyMantenimientosFilters = function () {
        const getSelectValuesSafe = (id) => {
            const el = document.getElementById(id);
            if (!el) return [];
            return Array.from(el.selectedOptions || []).map(o => o.value).filter(v => v !== '' && v !== 'todos');
        };

        const search = (document.getElementById('mant-table-search')?.value || '').toLowerCase().trim();
        const contratos = getSelectValuesSafe('mant-filter-contrato');
        const subregiones = getSelectValuesSafe('mant-filter-subregion');
        const municipios = getSelectValuesSafe('mant-filter-municipio');
        const estados = getSelectValuesSafe('mant-filter-estado');
        const vigencias = getSelectValuesSafe('mant-filter-vigencia');
        const supervisores = getSelectValuesSafe('mant-filter-supervisor');

        window.filteredMantenimientos = window.mantenimientosData.filter(r => {
            const str = Object.values(r).map(v => String(v || '').toLowerCase()).join(' ');
            const mSearch = !search || str.includes(search);
            const mCont = contratos.length === 0 || contratos.includes(r['N° CONTRATO']);
            const mSub = subregiones.length === 0 || subregiones.some(s => String(r['SUBREGION'] || '').toUpperCase().includes(s.toUpperCase()));
            const mMun = municipios.length === 0 || municipios.includes(r['MUNICIPIO']);
            const mEst = estados.length === 0 || estados.includes(r['ESTADO']);
            const mVig = vigencias.length === 0 || vigencias.includes(r['VIGENCIA']);
            const mSup = supervisores.length === 0 || supervisores.includes(r['SUPERVISOR']);

            return mSearch && mCont && mSub && mMun && mEst && mVig && mSup;
        });

        window.currentMantPage = 1;
        window.renderMantenimientosKPIs();
        window.renderMantenimientosTable();
        window.updateMantenimientosMap();
    };

    window.resetMantenimientosFilters = function () {
        ['mant-filter-contrato', 'mant-filter-subregion', 'mant-filter-municipio', 'mant-filter-estado', 'mant-filter-vigencia', 'mant-filter-supervisor'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                Array.from(el.options).forEach(o => o.selected = false);
                el.dispatchEvent(new Event('change'));
            }
        });
        const searchInput = document.getElementById('mant-table-search');
        if (searchInput) searchInput.value = '';
        window.applyMantenimientosFilters();
    };

    window.renderMantenimientosTable = function () {
        const tbody = document.getElementById('mant-table-body');
        const info = document.getElementById('mant-table-info');
        const pag = document.getElementById('mant-table-pagination');
        if (!tbody) return;

        const data = window.filteredMantenimientos;
        const total = data.length;
        const totalPages = Math.ceil(total / rowsPerMantPage) || 1;
        const start = (window.currentMantPage - 1) * rowsPerMantPage;
        const paginated = data.slice(start, start + rowsPerMantPage);

        if (paginated.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="text-center py-8 text-slate-400 font-semibold">No se encontraron contratos de mantenimientos subregionales con los filtros seleccionados.</td></tr>`;
            if (info) info.textContent = 'Mostrando 0 registros';
            if (pag) pag.innerHTML = '';
            return;
        }

        tbody.innerHTML = paginated.map(r => `
            <tr class="hover:bg-slate-50 transition border-b border-slate-100">
                <td class="px-4 py-3 font-black text-slate-900">${r['N° CONTRATO']}</td>
                <td class="px-4 py-3 font-semibold text-slate-600">${r['TIPO DE CONTRATO']}</td>
                <td class="px-4 py-3">
                    <span class="font-bold text-slate-800">${r['SUBREGION'] || 'TODAS'}</span>
                    ${r['MUNICIPIO'] ? `<span class="block text-[10px] text-slate-400">${r['MUNICIPIO']}</span>` : ''}
                </td>
                <td class="px-4 py-3 text-slate-700 max-w-xs truncate" title="${r['OBJETO']}">${(r['OBJETO'] || '').slice(0, 75)}...</td>
                <td class="px-4 py-3 font-bold text-slate-900 text-right">${window.formatCOP(r['VALOR TOTAL'])}</td>
                <td class="px-4 py-3">
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${r['ESTADO'] === 'EN EJECUCIÓN' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
                        ${r['ESTADO']}
                    </span>
                </td>
                <td class="px-4 py-3 font-semibold text-slate-600">${(r['SUPERVISOR'] || 'Por definir').slice(0, 25)}</td>
                <td class="px-4 py-3 text-center">
                    <button onclick="generateProfessionalPDF(rawData.find(x => x['N° CONTRATO'] === '${r['N° CONTRATO']}'))" class="px-3 py-1 text-xs font-bold rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition border border-emerald-200">
                        <i class="fa-solid fa-file-pdf mr-1"></i> Ficha PDF
                    </button>
                </td>
            </tr>
        `).join('');

        if (info) info.textContent = `Mostrando ${start + 1} - ${Math.min(start + rowsPerMantPage, total)} de ${total} contratos`;
        if (pag) {
            pag.innerHTML = `
                <button onclick="if(currentMantPage>1){currentMantPage--;renderMantenimientosTable();}" class="px-2.5 py-1 text-xs font-bold rounded border ${window.currentMantPage > 1 ? 'bg-white hover:bg-slate-100' : 'opacity-40 cursor-not-allowed'}"><i class="fa-solid fa-chevron-left"></i></button>
                <span class="px-3 py-1 text-xs font-bold text-slate-700">Pág ${window.currentMantPage} de ${totalPages}</span>
                <button onclick="if(currentMantPage<${totalPages}){currentMantPage++;renderMantenimientosTable();}" class="px-2.5 py-1 text-xs font-bold rounded border ${window.currentMantPage < totalPages ? 'bg-white hover:bg-slate-100' : 'opacity-40 cursor-not-allowed'}"><i class="fa-solid fa-chevron-right"></i></button>
            `;
        }
    };

    window.initMantenimientosMap = function () {
        const container = document.getElementById('mantenimientos-map');
        if (!container || window.mantenimientosMap) return;

        try {
            window.mantenimientosMap = new maplibregl.Map({
                container: 'mantenimientos-map',
                style: 'https://tiles.openfreemap.org/styles/positron',
                center: [-75.55, 6.85],
                zoom: 7.2,
                attributionControl: false
            });

            window.mantenimientosMap.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

            window.mantenimientosMap.on('load', async () => {
                window.updateMantenimientosMap();
            });
        } catch (e) {
            console.warn('[DDF] Error iniciando mapa de mantenimientos:', e);
        }
    };

    window.updateMantenimientosMap = function () {
        if (!window.mantenimientosMap) return;

        // Limpiar marcadores anteriores si existen
        if (window.mantMarkers) {
            window.mantMarkers.forEach(m => m.remove());
        }
        window.mantMarkers = [];

        // Coordenadas aproximadas representativas de las subregiones de Antioquia
        const subregCoords = {
            'ÁREA METROPOLITANA': [-75.567, 6.251],
            'BAJO CAUCA': [-75.197, 7.986],
            'MAGDALENA MEDIO': [-74.402, 6.491],
            'NORDESTE': [-74.908, 6.953],
            'NORTE': [-75.461, 6.942],
            'OCCIDENTE': [-75.922, 6.557],
            'ORIENTE': [-75.373, 5.966],
            'SUROESTE': [-75.821, 5.845],
            'URABÁ': [-76.634, 7.882],
            'TODAS': [-75.55, 6.85]
        };

        window.filteredMantenimientos.forEach(r => {
            const sub = String(r['SUBREGION'] || 'TODAS').trim().toUpperCase();
            let coords = subregCoords[sub] || subregCoords['TODAS'];

            // Crear popup informativo
            const popupHtml = `
                <div style="font-family:'Plus Jakarta Sans',sans-serif;padding:6px;max-width:260px;">
                    <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
                        <span style="background:#ECFDF5;color:#0B5640;font-weight:800;font-size:9px;padding:2px 6px;rounded:4px;">MANTENIMIENTO</span>
                        <span style="font-weight:900;font-size:12px;color:#0F172A;">${r['N° CONTRATO']}</span>
                    </div>
                    <p style="font-size:10px;font-weight:700;color:#0B5640;margin:0 0 4px 0;">Subregión: ${r['SUBREGION'] || 'Sin dato'}</p>
                    <p style="font-size:9.5px;color:#475569;margin:0 0 6px 0;line-height:1.3;">${(r['OBJETO'] || '').slice(0, 90)}...</p>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;padding-top:6px;border-top:1px solid #E2E8F0;">
                        <span style="font-size:10.5px;font-weight:900;color:#0F172A;">${window.formatCOP(r['VALOR TOTAL'])}</span>
                        <button onclick="generateProfessionalPDF(rawData.find(x => x['N° CONTRATO'] === '${r['N° CONTRATO']}'))" style="background:#0B5640;color:white;font-size:9px;font-weight:700;padding:3px 8px;border-radius:4px;border:none;cursor:pointer;">
                            Ficha PDF
                        </button>
                    </div>
                </div>
            `;

            const el = document.createElement('div');
            el.className = 'mant-map-marker';
            el.style.width = '24px';
            el.style.height = '24px';
            el.style.borderRadius = '50%';
            el.style.background = '#059669';
            el.style.border = '2.5px solid #FFFFFF';
            el.style.boxShadow = '0 2px 8px rgba(0,0,0,0.3)';
            el.style.cursor = 'pointer';
            el.style.display = 'flex';
            el.style.alignItems = 'center';
            el.style.justifyContent = 'center';
            el.innerHTML = '<i class="fa-solid fa-road" style="color:white;font-size:10px;"></i>';

            // Jitter para evitar solapamiento exacto en la misma subregión
            const jitterLat = (Math.random() - 0.5) * 0.15;
            const jitterLng = (Math.random() - 0.5) * 0.15;
            const markerCoords = [coords[0] + jitterLng, coords[1] + jitterLat];

            const marker = new maplibregl.Marker({ element: el })
                .setLngLat(markerCoords)
                .setPopup(new maplibregl.Popup({ offset: 15 }).setHTML(popupHtml))
                .addTo(window.mantenimientosMap);

            window.mantMarkers.push(marker);
        });
    };

    // ==============================================================================================
    // 5. PESTAÑA ESPECIALIZADA: ESTABILIZACIÓN
    // ==============================================================================================
    window.estabilizacionMap = null;
    window.estabilizacionData = [];
    window.filteredEstabilizacion = [];
    window.currentEstabPage = 1;
    const rowsPerEstabPage = 10;

    window.initEstabilizacionTab = function () {
        window.estabilizacionData = window.rawData.filter(r => {
            const c = String(r['CLASIFICACIÓN'] || r['CLASIFICACION'] || '').trim().toUpperCase();
            return c.includes('ESTABILIZACI');
        });
        window.filteredEstabilizacion = [...window.estabilizacionData];

        window.renderEstabilizacionKPIs();
        window.updateEstabilizacionFilterOptions();
        window.renderEstabilizacionTable();
        window.initEstabilizacionMap();

        // Enlazar eventos de filtros
        ['estab-filter-contrato', 'estab-filter-subregion', 'estab-filter-estado', 'estab-filter-vigencia', 'estab-filter-contratista'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('change', window.applyEstabilizacionFilters);
                if (typeof initSearchableDropdown === 'function') {
                    initSearchableDropdown(id, 'Seleccionar...');
                }
            }
        });

        const searchInput = document.getElementById('estab-table-search');
        if (searchInput) {
            searchInput.addEventListener('input', window.applyEstabilizacionFilters);
        }

        const btnExport = document.getElementById('btn-export-estabilizacion-pdf');
        if (btnExport) {
            btnExport.onclick = () => window.exportSpecializedReport('Estabilización', window.filteredEstabilizacion);
        }
    };

    window.renderEstabilizacionTab = function () {
        if (!window.estabilizacionData || window.estabilizacionData.length === 0) {
            window.initEstabilizacionTab();
        } else {
            window.renderEstabilizacionKPIs();
            window.renderEstabilizacionTable();
            if (window.estabilizacionMap) {
                setTimeout(() => window.estabilizacionMap.resize(), 100);
                window.updateEstabilizacionMap();
            } else {
                window.initEstabilizacionMap();
            }
        }
    };

    window.renderEstabilizacionKPIs = function () {
        const data = window.filteredEstabilizacion;
        const total = data.length;
        const activos = data.filter(r => String(r['ESTADO'] || '').toUpperCase().includes('EJECUCI')).length;

        let inversion = 0;
        const subregiones = new Set();

        data.forEach(r => {
            inversion += window.parseNumClean(r['VALOR TOTAL '] || r['VALOR TOTAL']);
            if (r['SUBREGION']) subregiones.add(r['SUBREGION']);
        });

        const elTot = document.getElementById('kpi-estab-total'); if (elTot) elTot.textContent = total;
        const elAct = document.getElementById('kpi-estab-activos'); if (elAct) elAct.textContent = activos;
        const elInv = document.getElementById('kpi-estab-inversion'); if (elInv) elInv.textContent = window.formatCOP(inversion);
        const elCob = document.getElementById('kpi-estab-cobertura'); if (elCob) elCob.textContent = `${subregiones.size} subregiones`;

        const badge = document.getElementById('estab-map-count-badge');
        if (badge) badge.textContent = `Mostrando ${total} contrato${total > 1 ? 's' : ''}`;
    };

    window.updateEstabilizacionFilterOptions = function () {
        const getSelectValuesSafe = (id) => {
            const el = document.getElementById(id);
            if (!el) return [];
            return Array.from(el.selectedOptions || []).map(o => o.value).filter(v => v !== '' && v !== 'todos');
        };

        const curContrato = getSelectValuesSafe('estab-filter-contrato');
        const curSubregion = getSelectValuesSafe('estab-filter-subregion');
        const curEstado = getSelectValuesSafe('estab-filter-estado');
        const curVigencia = getSelectValuesSafe('estab-filter-vigencia');
        const curContratista = getSelectValuesSafe('estab-filter-contratista');

        const upd = (id, field, curVals) => {
            const sel = document.getElementById(id);
            if (!sel) return;
            const options = [...new Set(window.estabilizacionData.map(r => String(r[field] || '').trim()).filter(Boolean))].sort();
            const valid = curVals.filter(v => options.includes(v));

            sel.innerHTML = '<option value="">Todos</option>' + options.map(o => `<option value="${o}" ${valid.includes(o) ? 'selected' : ''}>${o}</option>`).join('');
            if (typeof initSearchableDropdown === 'function') {
                initSearchableDropdown(id, 'Seleccionar...');
            }
        };

        upd('estab-filter-contrato', 'N° CONTRATO', curContrato);
        upd('estab-filter-subregion', 'SUBREGION', curSubregion);
        upd('estab-filter-estado', 'ESTADO', curEstado);
        upd('estab-filter-vigencia', 'VIGENCIA', curVigencia);
        upd('estab-filter-contratista', 'CONTRATISTA', curContratista);
    };

    window.applyEstabilizacionFilters = function () {
        const getSelectValuesSafe = (id) => {
            const el = document.getElementById(id);
            if (!el) return [];
            return Array.from(el.selectedOptions || []).map(o => o.value).filter(v => v !== '' && v !== 'todos');
        };

        const search = (document.getElementById('estab-table-search')?.value || '').toLowerCase().trim();
        const contratos = getSelectValuesSafe('estab-filter-contrato');
        const subregiones = getSelectValuesSafe('estab-filter-subregion');
        const estados = getSelectValuesSafe('estab-filter-estado');
        const vigencias = getSelectValuesSafe('estab-filter-vigencia');
        const contratistas = getSelectValuesSafe('estab-filter-contratista');

        window.filteredEstabilizacion = window.estabilizacionData.filter(r => {
            const str = Object.values(r).map(v => String(v || '').toLowerCase()).join(' ');
            const mSearch = !search || str.includes(search);
            const mCont = contratos.length === 0 || contratos.includes(r['N° CONTRATO']);
            const mSub = subregiones.length === 0 || subregiones.some(s => String(r['SUBREGION'] || '').toUpperCase().includes(s.toUpperCase()));
            const mEst = estados.length === 0 || estados.includes(r['ESTADO']);
            const mVig = vigencias.length === 0 || vigencias.includes(r['VIGENCIA']);
            const mContra = contratistas.length === 0 || contratistas.includes(r['CONTRATISTA']);

            return mSearch && mCont && mSub && mEst && mVig && mContra;
        });

        window.currentEstabPage = 1;
        window.renderEstabilizacionKPIs();
        window.renderEstabilizacionTable();
        window.updateEstabilizacionMap();
    };

    window.resetEstabilizacionFilters = function () {
        ['estab-filter-contrato', 'estab-filter-subregion', 'estab-filter-estado', 'estab-filter-vigencia', 'estab-filter-contratista'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                Array.from(el.options).forEach(o => o.selected = false);
                el.dispatchEvent(new Event('change'));
            }
        });
        const searchInput = document.getElementById('estab-table-search');
        if (searchInput) searchInput.value = '';
        window.applyEstabilizacionFilters();
    };

    window.renderEstabilizacionTable = function () {
        const tbody = document.getElementById('estab-table-body');
        const info = document.getElementById('estab-table-info');
        const pag = document.getElementById('estab-table-pagination');
        if (!tbody) return;

        const data = window.filteredEstabilizacion;
        const total = data.length;
        const totalPages = Math.ceil(total / rowsPerEstabPage) || 1;
        const start = (window.currentEstabPage - 1) * rowsPerEstabPage;
        const paginated = data.slice(start, start + rowsPerEstabPage);

        if (paginated.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="text-center py-8 text-slate-400 font-semibold">No se encontraron contratos de estabilización con los filtros seleccionados.</td></tr>`;
            if (info) info.textContent = 'Mostrando 0 registros';
            if (pag) pag.innerHTML = '';
            return;
        }

        tbody.innerHTML = paginated.map(r => `
            <tr class="hover:bg-slate-50 transition border-b border-slate-100">
                <td class="px-4 py-3 font-black text-slate-900">${r['N° CONTRATO']}</td>
                <td class="px-4 py-3 font-bold text-blue-900">${r['SUBREGION'] || 'TODAS'}</td>
                <td class="px-4 py-3 font-semibold text-slate-700">${(r['CONTRATISTA'] || '').slice(0, 30)}...</td>
                <td class="px-4 py-3 text-slate-700 max-w-xs truncate" title="${r['OBJETO']}">${(r['OBJETO'] || '').slice(0, 75)}...</td>
                <td class="px-4 py-3 font-bold text-slate-900 text-right">${window.formatCOP(r['VALOR TOTAL'])}</td>
                <td class="px-4 py-3">
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${r['ESTADO'] === 'EN EJECUCIÓN' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'}">
                        ${r['ESTADO']}
                    </span>
                </td>
                <td class="px-4 py-3 font-semibold text-slate-600">${r['SUPERVISOR'] || 'Juan Diego Aguirre Londoño'}</td>
                <td class="px-4 py-3 text-center">
                    <button onclick="generateProfessionalPDF(rawData.find(x => x['N° CONTRATO'] === '${r['N° CONTRATO']}'))" class="px-3 py-1 text-xs font-bold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition border border-blue-200">
                        <i class="fa-solid fa-file-pdf mr-1"></i> Ficha PDF
                    </button>
                </td>
            </tr>
        `).join('');

        if (info) info.textContent = `Mostrando ${start + 1} - ${Math.min(start + rowsPerEstabPage, total)} de ${total} contratos`;
        if (pag) {
            pag.innerHTML = `
                <button onclick="if(currentEstabPage>1){currentEstabPage--;renderEstabilizacionTable();}" class="px-2.5 py-1 text-xs font-bold rounded border ${window.currentEstabPage > 1 ? 'bg-white hover:bg-slate-100' : 'opacity-40 cursor-not-allowed'}"><i class="fa-solid fa-chevron-left"></i></button>
                <span class="px-3 py-1 text-xs font-bold text-slate-700">Pág ${window.currentEstabPage} de ${totalPages}</span>
                <button onclick="if(currentEstabPage<${totalPages}){currentEstabPage++;renderEstabilizacionTable();}" class="px-2.5 py-1 text-xs font-bold rounded border ${window.currentEstabPage < totalPages ? 'bg-white hover:bg-slate-100' : 'opacity-40 cursor-not-allowed'}"><i class="fa-solid fa-chevron-right"></i></button>
            `;
        }
    };

    window.initEstabilizacionMap = function () {
        const container = document.getElementById('estabilizacion-map');
        if (!container || window.estabilizacionMap) return;

        try {
            window.estabilizacionMap = new maplibregl.Map({
                container: 'estabilizacion-map',
                style: 'https://tiles.openfreemap.org/styles/positron',
                center: [-75.55, 6.85],
                zoom: 7.2,
                attributionControl: false
            });

            window.estabilizacionMap.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

            window.estabilizacionMap.on('load', async () => {
                window.updateEstabilizacionMap();
            });
        } catch (e) {
            console.warn('[DDF] Error iniciando mapa de estabilización:', e);
        }
    };

    window.updateEstabilizacionMap = function () {
        if (!window.estabilizacionMap) return;

        if (window.estabMarkers) {
            window.estabMarkers.forEach(m => m.remove());
        }
        window.estabMarkers = [];

        const subregCoords = {
            'ÁREA METROPOLITANA': [-75.567, 6.251],
            'BAJO CAUCA': [-75.197, 7.986],
            'MAGDALENA MEDIO': [-74.402, 6.491],
            'NORDESTE': [-74.908, 6.953],
            'NORTE': [-75.461, 6.942],
            'OCCIDENTE': [-75.922, 6.557],
            'ORIENTE': [-75.373, 5.966],
            'SUROESTE': [-75.821, 5.845],
            'URABÁ': [-76.634, 7.882],
            'TODAS': [-75.55, 6.85]
        };

        window.filteredEstabilizacion.forEach(r => {
            const sub = String(r['SUBREGION'] || 'TODAS').trim().toUpperCase();
            let coords = subregCoords[sub] || subregCoords['TODAS'];

            const popupHtml = `
                <div style="font-family:'Plus Jakarta Sans',sans-serif;padding:6px;max-width:270px;">
                    <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
                        <span style="background:#EFF6FF;color:#1D4ED8;font-weight:800;font-size:9px;padding:2px 6px;border-radius:4px;">ESTABILIZACIÓN</span>
                        <span style="font-weight:900;font-size:12px;color:#0F172A;">${r['N° CONTRATO']}</span>
                    </div>
                    <p style="font-size:10px;font-weight:700;color:#1D4ED8;margin:0 0 4px 0;">Subregión: ${r['SUBREGION'] || 'Sin dato'}</p>
                    <p style="font-size:9.5px;color:#475569;margin:0 0 4px 0;">Contratista: ${r['CONTRATISTA'] || 'Por definir'}</p>
                    <p style="font-size:9px;color:#64748B;margin:0 0 6px 0;line-height:1.3;">${(r['OBJETO'] || '').slice(0, 85)}...</p>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;padding-top:6px;border-top:1px solid #E2E8F0;">
                        <span style="font-size:10.5px;font-weight:900;color:#0F172A;">${window.formatCOP(r['VALOR TOTAL'])}</span>
                        <button onclick="generateProfessionalPDF(rawData.find(x => x['N° CONTRATO'] === '${r['N° CONTRATO']}'))" style="background:#2563EB;color:white;font-size:9px;font-weight:700;padding:3px 8px;border-radius:4px;border:none;cursor:pointer;">
                            Ficha PDF
                        </button>
                    </div>
                </div>
            `;

            const el = document.createElement('div');
            el.className = 'estab-map-marker';
            el.style.width = '24px';
            el.style.height = '24px';
            el.style.borderRadius = '50%';
            el.style.background = '#2563EB';
            el.style.border = '2.5px solid #FFFFFF';
            el.style.boxShadow = '0 2px 8px rgba(0,0,0,0.3)';
            el.style.cursor = 'pointer';
            el.style.display = 'flex';
            el.style.alignItems = 'center';
            el.style.justifyContent = 'center';
            el.innerHTML = '<i class="fa-solid fa-mountain" style="color:white;font-size:10px;"></i>';

            const jitterLat = (Math.random() - 0.5) * 0.12;
            const jitterLng = (Math.random() - 0.5) * 0.12;
            const markerCoords = [coords[0] + jitterLng, coords[1] + jitterLat];

            const marker = new maplibregl.Marker({ element: el })
                .setLngLat(markerCoords)
                .setPopup(new maplibregl.Popup({ offset: 15 }).setHTML(popupHtml))
                .addTo(window.estabilizacionMap);

            window.estabMarkers.push(marker);
        });
    };

    // ==============================================================================================
    // 6. GENERADOR DE FICHAS TÉCNICAS EN PDF REESTRUCTURADO Y MEJORADO
    // ==============================================================================================
    async function getBase64ImageFromURL(url) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'Anonymous';
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                if (ctx) ctx.drawImage(img, 0, 0);
                const format = (url.includes('.png') || url.endsWith('.png')) ? 'image/png' : 'image/jpeg';
                resolve(canvas.toDataURL(format, format === 'image/jpeg' ? 0.85 : undefined));
            };
            img.onerror = () => reject(new Error('Image load error: ' + url));
            img.src = url;
        });
    }
    window.getBase64ImageFromURL = getBase64ImageFromURL;

    window.generateProfessionalPDF = async function (row) {
        if (!row) return;

        const btnPdf = document.getElementById('btn-export-pdf');
        const originalText = btnPdf ? btnPdf.innerHTML : 'Exportar PDF';
        if (btnPdf) {
            btnPdf.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Generando Ficha Técnica...';
            btnPdf.disabled = true;
        }

        try {
            pdfMake.fonts = {
                Poppins: {
                    normal: 'https://cdn.jsdelivr.net/fontsource/fonts/poppins@latest/latin-400-normal.ttf',
                    bold: 'https://cdn.jsdelivr.net/fontsource/fonts/poppins@latest/latin-700-normal.ttf',
                    italics: 'https://cdn.jsdelivr.net/fontsource/fonts/poppins@latest/latin-400-italic.ttf',
                    bolditalics: 'https://cdn.jsdelivr.net/fontsource/fonts/poppins@latest/latin-700-italic.ttf'
                }
            };

            const numContrato = String(row['N° CONTRATO'] || row['CONVENIO'] || 'S/N').trim();
            const logoBase64 = await getBase64ImageFromURL('./assets/escudo_antioquia.png').catch(() => null);

            // Cargar fotos locales si es el contrato de ejemplo 26OO111B2863
            let fotosLocales = [];
            const fotosDrive = (typeof window.cargarIndiceFotos === 'function') ? ((await window.cargarIndiceFotos())[numContrato] || null) : null;
            if (fotosDrive && Array.isArray(fotosDrive.antes) && fotosDrive.antes.length) {
                const paths = fotosDrive.antes.slice(0, 4);
                for (let p of paths) {
                    try {
                        const b64 = await getBase64ImageFromURL(p);
                        if (b64) fotosLocales.push({ base64: b64, stage: 'Antes', label: p.split('/').pop() });
                    } catch (e) { }
                }
            }

            // Datos financieros
            const valInicial = window.parseNumClean(row['VALOR INICIAL']);
            const valAdiciones = window.parseNumClean(row['VALOR TOTAL ADICIONES']);
            const valTotal = window.parseNumClean(row['VALOR TOTAL '] || row['VALOR TOTAL']);
            const valActasOtras = window.parseNumClean(row['VALOR ACTAS OTRAS VIGENCIAS']);
            const valActas2024 = window.parseNumClean(row['VALOR ACTAS 2024']);
            const valActas2025 = window.parseNumClean(row['VALOR ACTAS 2025']);
            const valTotalPagado = window.parseNumClean(row['VALOR TOTAL PAGADO']);
            const diferencia = window.parseNumClean(row['DIFERENCIA']) || Math.max(0, valTotal - valTotalPagado);

            // Alcance en Longitud (CERO m2)
            let pdfAlcKm = window.parseNumClean(row['ALCANCE (KM)'] || row['ALCANCE']);
            if (pdfAlcKm === 0) {
                const m = window.parseNumClean(row['ALCANCE (M)'] || row['LONGITUD CONTRATADA']);
                if (m > 0) pdfAlcKm = m / 1000;
            }
            if (pdfAlcKm === 0) {
                pdfAlcKm = (window.parseNumClean(row['MANTENIDA (S)']) || 0) +
                    (window.parseNumClean(row['MEJORADA (S)']) || 0) +
                    (window.parseNumClean(row['MANTENIDA (T)']) || 0) +
                    (window.parseNumClean(row['MEJORADA (T)']) || 0);
            }

            // Relación de adiciones
            const adicionesArray = [];
            for (let i = 1; i <= 8; i++) {
                const vAd = window.parseNumClean(row[`ADICIÓN ${i}`] || row[`ADICION ${i}`]);
                if (vAd > 0) adicionesArray.push(`Adición ${i}: ${window.formatCOP(vAd)}`);
            }

            // Document Definition de pdfMake
            const docDef = {
                pageSize: 'A4',
                pageOrientation: 'portrait',
                pageMargins: [36, 32, 36, 32],
                defaultStyle: { font: 'Poppins', fontSize: 8.5, color: '#1E293B' },
                header: (currentPage, pageCount) => ({
                    margin: [36, 12, 36, 0],
                    columns: [
                        { text: 'GOBERNACIÓN DE ANTIOQUIA · SECRETARÍA DE INFRAESTRUCTURA FÍSICA · DIRECCIÓN DE DESARROLLO FÍSICO', fontSize: 6.5, bold: true, color: '#94A3B8' },
                        { text: `CONTRATO N° ${numContrato}`, alignment: 'right', fontSize: 7, bold: true, color: '#0B5640' }
                    ]
                }),
                footer: (currentPage, pageCount) => ({
                    margin: [36, 10, 36, 0],
                    columns: [
                        { text: 'DIRECTOR: JUAN DIEGO AGUIRRE LONDOÑO · DIRECCIÓN DE DESARROLLO FÍSICO', fontSize: 6.5, color: '#94A3B8', bold: true },
                        { text: `CONTRATO ${numContrato}`, alignment: 'center', fontSize: 6.5, color: '#94A3B8', bold: true },
                        { text: `Página ${currentPage} / ${pageCount}`, alignment: 'right', fontSize: 6.5, color: '#64748B', bold: true }
                    ]
                }),
                content: [
                    // Portada e Identificación Institucional
                    {
                        columns: [
                            logoBase64 ? { image: logoBase64, width: 34, alignment: 'left' } : { text: '' },
                            {
                                stack: [
                                    { text: 'GOBERNACIÓN DE ANTIOQUIA', fontSize: 9.5, bold: true, color: '#0B5640', letterSpacing: 0.8 },
                                    { text: 'SECRETARÍA DE INFRAESTRUCTURA FÍSICA', fontSize: 7.2, bold: true, color: '#475569', letterSpacing: 0.4 },
                                    { text: 'DIRECCIÓN DE DESARROLLO FÍSICO', fontSize: 7.8, bold: true, color: '#0B5640', letterSpacing: 0.5 }
                                ],
                                margin: [8, 0, 0, 0],
                                width: '*'
                            },
                            {
                                stack: [
                                    { text: 'FICHA TÉCNICA Y FINANCIERA', fontSize: 7, bold: true, color: '#64748B', alignment: 'right' },
                                    { text: numContrato, fontSize: 13, bold: true, color: '#0F172A', alignment: 'right' },
                                    {
                                        table: {
                                            body: [[{
                                                text: (row['ESTADO'] || 'EN EJECUCIÓN').toUpperCase(),
                                                fontSize: 6.5,
                                                bold: true,
                                                color: '#0B5640',
                                                fillColor: '#E6F4EA',
                                                alignment: 'center',
                                                margin: [6, 2, 6, 2]
                                            }]]
                                        },
                                        layout: 'noBorders',
                                        margin: [0, 0, 0, 4]
                                    }
                                ],
                                width: 'auto'
                            }
                        ],
                        margin: [0, 0, 0, 8]
                    },
                    { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 523, y2: 0, lineWidth: 1, lineColor: '#0B5640' }], margin: [0, 2, 0, 8] },

                    { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 523, y2: 0, lineWidth: 1, lineColor: '#0B5640' }], margin: [0, 2, 0, 8] },

                    // Bloque de KPIs Principales
                    // Bloque de KPIs Principales
                    {
                        columns: [
                            {
                                stack: [
                                    {
                                        text: `${(Number(row['EJECUCIÓN FÍSICA'] || 0)).toFixed(1)}%`, fontSize: 16, bold: true, color: '#0B5640'
                                    },
                                    { text: 'AVANCE FÍSICO', fontSize: 6.5, bold: true, color: '#64748B' }
                                ],
                                width: '25%'
                            },
                            {
                                stack: [
                                    { text: `${(Number(row['EJECUCIÓN FINANCIERA'] || 0)).toFixed(1)}%`, fontSize: 16, bold: true, color: '#2563EB' },
                                    { text: 'AVANCE FINANCIERO', fontSize: 6.5, bold: true, color: '#64748B' }
                                ],
                                width: '25%'
                            },
                            {
                                stack: [
                                    { text: window.formatCOP(valTotal), fontSize: 14, bold: true, color: '#0F172A' },
                                    { text: 'VALOR TOTAL CONTRATADO', fontSize: 6.5, bold: true, color: '#64748B' }
                                ],
                                width: '25%'
                            },
                            {
                                stack: [
                                    { text: window.formatCOP(valTotalPagado), fontSize: 14, bold: true, color: '#059669' },
                                    { text: 'TOTAL PAGADO EN ACTAS', fontSize: 6.5, bold: true, color: '#64748B' }
                                ],
                                width: '25%'
                            }
                        ],
                        margin: [0, 0, 0, 10]
                    },

                    // SECCIÓN A: INFORMACIÓN GENERAL Y CONTRACTUAL
                    {
                        table: {
                            widths: ['*'],
                            body: [[{
                                text: 'INFORMACIÓN GENERAL Y TERRITORIAL',
                                fontSize: 7.5,
                                bold: true,
                                color: '#FFFFFF',
                                fillColor: '#0B5640',
                                margin: [4, 2.5, 4, 2.5]
                            }]]
                        },
                        layout: 'noBorders',
                        margin: [0, 0, 0, 4]
                    },
                    {
                        table: {
                            widths: ['24%', '26%', '24%', '26%'],
                            body: [
                                [
                                    { text: 'N° CONTRATO:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: numContrato, bold: true, fontSize: 7.5, color: '#0F172A' },
                                    { text: 'TIPO DE CONTRATO:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: row['TIPO DE CONTRATO'] || 'OBRA', fontSize: 7.5 }
                                ],
                                [
                                    { text: 'CLASIFICACIÓN:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: row['CLASIFICACIÓN'] || '-', fontSize: 7.5 },
                                    { text: 'FUENTE FINANCIACIÓN:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: row['FUENTE DE FINANCIACIÓN'] || 'RECURSOS PROPIOS', fontSize: 7.5 }
                                ],
                                [
                                    { text: 'SUBREGIÓN:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: row['SUBREGION'] || 'TODAS', bold: true, fontSize: 7.5 },
                                    { text: 'MUNICIPIO:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: row['MUNICIPIO'] || 'Sin dato', fontSize: 7.5 }
                                ],
                                [
                                    { text: 'CONTRATISTA:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: row['CONTRATISTA'] || 'Por definir', colSpan: 3, bold: true, fontSize: 7.5 },
                                    {}, {}
                                ],
                                ...(row['CONFORMACIÓN CONTRATISTA PLURAL'] ? [[
                                    { text: 'CONFORMACIÓN PLURAL:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: row['CONFORMACIÓN CONTRATISTA PLURAL'], colSpan: 3, fontSize: 7 },
                                    {}, {}
                                ]] : []),
                                [
                                    { text: 'SUPERVISOR:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: row['SUPERVISOR'] || 'Por definir', fontSize: 7.5 },
                                    { text: 'SUPERVISOR DE APOYO:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: row['SUPERVISOR DE APOYO'] || 'N/A', fontSize: 7.5 }
                                ],
                                [
                                    { text: 'FECHA INICIO:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: row['FECHA INICIO'] || 'Por definir', fontSize: 7.5 },
                                    { text: 'FECHA TERMINACIÓN / NFT:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: row['FECHA FIN '] || row['FECHA DE TERMINACIÓN INICIAL'] || 'Por definir', bold: true, fontSize: 7.5 }
                                ],
                                [
                                    { text: 'PLAZO INICIAL:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: `${row['PLAZO INCIAL (MESES)'] || 0} Meses`, fontSize: 7.5 },
                                    { text: 'ALCANCE / KM:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: row['ALCANCE (KM)'] ? `${row['ALCANCE (KM)']} km` : (row['MEJORADA (S)'] ? `${row['MEJORADA (S)']} km` : '-'), fontSize: 7.5 }
                                ]
                            ]
                        },
                        layout: {
                            hLineWidth: () => 0.4,
                            vLineWidth: () => 0.4,
                            hLineColor: () => '#E2E8F0',
                            vLineColor: () => '#E2E8F0'
                        },
                        margin: [0, 0, 0, 8]
                    },

                    // Objeto Contractual Completo
                    {
                        stack: [
                            { text: 'OBJETO CONTRACTUAL:', fontSize: 7.5, bold: true, color: '#0B5640', margin: [0, 0, 0, 2] },
                            {
                                text: row['OBJETO'] || row['DESCRIPCIÓN'] || 'Sin objeto registrado en el sistema.',
                                fontSize: 7.2,
                                color: '#334155',
                                lineHeight: 1.25,
                                alignment: 'justify',
                                margin: [0, 0, 0, 8]
                            }
                        ]
                    },

                    // SECCIÓN B: INFORMACIÓN FINANCIERA DETALLADA, ACTAS Y ADICIONES
                    {
                        table: {
                            widths: ['*'],
                            body: [[{
                                text: 'ESTRUCTURA FINANCIERA, ADICIONES Y ACTAS DE PAGO',
                                fontSize: 7.5,
                                bold: true,
                                color: '#FFFFFF',
                                fillColor: '#0B5640',
                                margin: [4, 2.5, 4, 2.5]
                            }]]
                        },
                        layout: 'noBorders',
                        margin: [0, 4, 0, 4]
                    },
                    {
                        table: {
                            widths: ['24%', '26%', '24%', '26%'],
                            body: [
                                [
                                    { text: 'VALOR INICIAL:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: window.formatCOP(valInicial), bold: true, fontSize: 7.5 },
                                    { text: 'VALOR ADICIONES:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: window.formatCOP(valAdiciones), fontSize: 7.5 }
                                ],
                                [
                                    { text: 'VALOR TOTAL ACTUALIZADO:', bold: true, fontSize: 7, color: '#0B5640' },
                                    { text: window.formatCOP(valTotal), bold: true, fontSize: 8, color: '#0B5640' },
                                    { text: 'CANTIDAD DE ADICIONES:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: `${row['CANTIDAD DE ADICIONES'] || 0} Adiciones`, fontSize: 7.5 }
                                ],
                                ...(adicionesArray.length > 0 ? [[
                                    { text: 'DESGLOSE ADICIONES:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: adicionesArray.join('  ·  '), colSpan: 3, fontSize: 7, color: '#2563EB' },
                                    {}, {}
                                ]] : []),
                                [
                                    { text: 'ACTAS OTRAS VIGENCIAS:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: window.formatCOP(valActasOtras), fontSize: 7.5 },
                                    { text: 'ACTAS VIGENCIA 2024:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: window.formatCOP(valActas2024), fontSize: 7.5 }
                                ],
                                [
                                    { text: 'ACTAS VIGENCIA 2025:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: window.formatCOP(valActas2025), fontSize: 7.5 },
                                    { text: 'TOTAL PAGADO EN ACTAS:', bold: true, fontSize: 7.5, color: '#059669' },
                                    { text: window.formatCOP(valTotalPagado), bold: true, fontSize: 8, color: '#059669' }
                                ],
                                [
                                    { text: 'SALDO POR PAGAR / DIF.:', bold: true, fontSize: 7, color: '#D97706' },
                                    { text: window.formatCOP(diferencia), bold: true, fontSize: 8, color: '#D97706' },
                                    { text: 'CUENTA IDEA:', bold: true, fontSize: 7, color: '#475569' },
                                    { text: `${row['CUENTA IDEA'] || 'No registra'} ${row['ESTADO DE CUENTA IDEA'] ? '(' + row['ESTADO DE CUENTA IDEA'] + ')' : ''}`, fontSize: 7 }
                                ]
                            ]
                        },
                        layout: {
                            hLineWidth: () => 0.4,
                            vLineWidth: () => 0.4,
                            hLineColor: () => '#E2E8F0',
                            vLineColor: () => '#E2E8F0'
                        },
                        margin: [0, 0, 0, 8]
                    },

                    // SECCIÓN C: MODIFICACIONES DE PLAZO, PRÓRROGAS Y SUSPENSIONES
                    ...(row['PRÓRROGAS'] || row['SUSPENSIONES'] || row['FECHA MÁXIMA PRÓRROGA'] ? [
                        {
                            table: {
                                widths: ['*'],
                                body: [[{
                                    text: 'TRAZABILIDAD DE PLAZOS, PRÓRROGAS Y SUSPENSIONES',
                                    fontSize: 7.5,
                                    bold: true,
                                    color: '#FFFFFF',
                                    fillColor: '#0B5640',
                                    margin: [4, 2.5, 4, 2.5]
                                }]]
                            },
                            layout: 'noBorders',
                            margin: [0, 4, 0, 4]
                        },
                        {
                            table: {
                                widths: ['24%', '76%'],
                                body: [
                                    ...(row['PRÓRROGAS'] ? [[
                                        { text: 'PRÓRROGAS:', bold: true, fontSize: 7, color: '#475569' },
                                        { text: `${row['PRÓRROGAS']} ${row['INICIO - FIN PRÓRROGA'] ? ' (' + row['INICIO - FIN PRÓRROGA'] + ')' : ''} ${row['FECHA MÁXIMA PRÓRROGA'] ? ' · Fecha Máx: ' + row['FECHA MÁXIMA PRÓRROGA'] : ''}`, fontSize: 7.2 }
                                    ]] : []),
                                    ...(row['SUSPENSIONES'] ? [[
                                        { text: 'SUSPENSIONES:', bold: true, fontSize: 7, color: '#475569' },
                                        { text: `${row['SUSPENSIONES']} ${row['FECHA INICIO DE SUSPENSIÓN'] ? ' [Inicio: ' + row['FECHA INICIO DE SUSPENSIÓN'] + ' - Fin: ' + (row['FECHA FIN DE SUSPENSIÓN'] || '') + ']' : ''}`, fontSize: 7.2 }
                                    ]] : []),
                                    ...(row['FECHA DE REANUDACIÓN / NUEVA FECHA DE TERMINACIÓN (NFT)'] ? [[
                                        { text: 'REANUDACIÓN / NFT:', bold: true, fontSize: 7, color: '#475569' },
                                        { text: row['FECHA DE REANUDACIÓN / NUEVA FECHA DE TERMINACIÓN (NFT)'], fontSize: 7.2, bold: true }
                                    ]] : [])
                                ]
                            },
                            layout: {
                                hLineWidth: () => 0.4,
                                vLineWidth: () => 0.4,
                                hLineColor: () => '#E2E8F0',
                                vLineColor: () => '#E2E8F0'
                            },
                            margin: [0, 0, 0, 8]
                        }
                    ] : []),

                    // SECCIÓN D: OBSERVACIONES TÉCNICAS, AMBIENTALES Y ADMINISTRATIVAS
                    {
                        table: {
                            widths: ['*'],
                            body: [[{
                                text: 'SEGUIMIENTO INTEGRAL: OBSERVACIONES TÉCNICAS, AMBIENTALES Y ADMINISTRATIVAS',
                                fontSize: 7.5,
                                bold: true,
                                color: '#FFFFFF',
                                fillColor: '#0B5640',
                                margin: [4, 2.5, 4, 2.5]
                            }]]
                        },
                        layout: 'noBorders',
                        margin: [0, 4, 0, 4]
                    },
                    {
                        stack: [
                            // Técnicas
                            {
                                text: '• OBSERVACIONES TÉCNICAS:',
                                bold: true,
                                fontSize: 7.5,
                                color: '#0B5640',
                                margin: [0, 2, 0, 1]
                            },
                            {
                                text: row['OBSERVACIONES  TÉCNICAS'] || row['OBSERVACIONES TÉCNICAS'] || 'Sin observaciones técnicas reportadas a la fecha.',
                                fontSize: 7.2,
                                color: '#334155',
                                lineHeight: 1.25,
                                margin: [8, 0, 0, 4]
                            },

                            // Administrativas, Jurídicas y Financieras
                            {
                                text: '• OBSERVACIONES ADMINISTRATIVAS, JURÍDICAS Y FINANCIERAS:',
                                bold: true,
                                fontSize: 7.5,
                                color: '#0B5640',
                                margin: [0, 2, 0, 1]
                            },
                            {
                                text: row['OBSERVACIONES ADMINISTRATIVAS, JURIDICAS Y FINANCIERAS'] || 'Sin observaciones administrativas o jurídicas reportadas.',
                                fontSize: 7.2,
                                color: '#334155',
                                lineHeight: 1.25,
                                margin: [8, 0, 0, 4]
                            },

                            // Ambientales
                            {
                                text: '• OBSERVACIONES AMBIENTALES:',
                                bold: true,
                                fontSize: 7.5,
                                color: '#0B5640',
                                margin: [0, 2, 0, 1]
                            },
                            {
                                text: row['OBSERVACIONES AMBIENTALES'] || 'Sin observaciones ambientales reportadas.',
                                fontSize: 7.2,
                                color: '#334155',
                                lineHeight: 1.25,
                                margin: [8, 0, 0, 4]
                            },

                            // Regalías / Sociales / Prediales si existen
                            // Regalías / Sociales / Prediales si existen
                            ...(row['OBSERVACIONES REGALÍAS'] ? [
                                { text: '• OBSERVACIONES REGALÍAS:', bold: true, fontSize: 7.5, color: '#0B5640', margin: [0, 2, 0, 1] },
                                { text: row['OBSERVACIONES REGALÍAS'], fontSize: 7.2, color: '#334155', margin: [8, 0, 0, 4] }
                            ] : []),
                            ...(row['OBSERVACIONES SOCIALES'] ? [
                                { text: '• OBSERVACIONES SOCIALES:', bold: true, fontSize: 7.5, color: '#0B5640', margin: [0, 2, 0, 1] },
                                { text: row['OBSERVACIONES SOCIALES'], fontSize: 7.2, color: '#334155', margin: [8, 0, 0, 4] }
                            ] : []),
                            ...(row['OBSERVACIONES PREDIALES'] ? [
                                { text: '• OBSERVACIONES PREDIALES:', bold: true, fontSize: 7.5, color: '#0B5640', margin: [0, 2, 0, 1] },
                                { text: row['OBSERVACIONES PREDIALES'], fontSize: 7.2, color: '#334155', margin: [8, 0, 0, 4] }
                            ] : []),
                            ...(row['ACTIVIDADES EN EJECUCIÓN'] ? [
                                { text: '• ACTIVIDADES EN EJECUCIÓN:', bold: true, fontSize: 7.5, color: '#2563EB', margin: [0, 2, 0, 1] },
                                { text: row['ACTIVIDADES EN EJECUCIÓN'], fontSize: 7.2, color: '#1E293B', margin: [8, 0, 0, 4] }
                            ] : [])
                        ],
                        margin: [0, 0, 0, 8]
                    },

                    // SECCIÓN E: REGISTRO FOTOGRÁFICO DE OBRA
                    ...(fotosLocales.length > 0 ? [
                        { text: '', pageBreak: 'before' },
                        {
                            table: {
                                widths: ['*'],
                                body: [[{
                                    text: 'EVIDENCIA CARTOGRÁFICA Y REGISTRO FOTOGRÁFICO DE OBRA',
                                    fontSize: 8,
                                    bold: true,
                                    color: '#FFFFFF',
                                    fillColor: '#0B5640',
                                    margin: [4, 3, 4, 3]
                                }]]
                            },
                            layout: 'noBorders',
                            margin: [0, 0, 0, 10]
                        },
                        {
                            columns: [
                                {
                                    stack: [
                                        { image: fotosLocales[0].base64, width: 250, height: 160, fit: [250, 160] },
                                        { text: 'Foto 01: K5+407 — Andes - Jericó', fontSize: 6.5, bold: true, color: '#475569', margin: [0, 2, 0, 8] }
                                    ],
                                    width: '50%'
                                },
                                {
                                    stack: [
                                        { image: fotosLocales[1].base64, width: 250, height: 160, fit: [250, 160] },
                                        { text: 'Foto 02: K0+431 — Andes - Jericó', fontSize: 6.5, bold: true, color: '#475569', margin: [0, 2, 0, 8] }
                                    ],
                                    width: '50%'
                                }
                            ]
                        },
                        {
                            columns: [
                                {
                                    stack: [
                                        { image: fotosLocales[2].base64, width: 250, height: 160, fit: [250, 160] },
                                        { text: 'Foto 03: K6+649 — Andes - Jericó', fontSize: 6.5, bold: true, color: '#475569', margin: [0, 2, 0, 8] }
                                    ],
                                    width: '50%'
                                },
                                {
                                    stack: [
                                        { image: fotosLocales[3].base64, width: 250, height: 160, fit: [250, 160] },
                                        { text: 'Foto 04: K7+307 — Andes - Jericó', fontSize: 6.5, bold: true, color: '#475569', margin: [0, 2, 0, 8] }
                                    ],
                                    width: '50%'
                                }
                            ]
                        }
                    ] : [])
                ]
            };

            // Cargar fotos locales si es el contrato de ejemplo 26OO111B2863

            pdfMake.createPdf(docDef).download(`Ficha_Tecnica_${numContrato}_DDF.pdf`);
            if (btnPdf) {
                btnPdf.innerHTML = originalText;
                btnPdf.disabled = false;
            }
        } catch (err) {
            console.error('[DDF] Error generando Ficha Técnica PDF:', err);
            if (btnPdf) {
                btnPdf.innerHTML = originalText;
                btnPdf.disabled = false;
            }
        }
    };


    // ==============================================================================================
    // 7. APERTURA Y ADAPTACIÓN INTEGRAL DE LA FICHA TÉCNICA (MODAL INSTITUCIONAL)
    // ==============================================================================================
    // ==============================================================================================
    // 7. APERTURA Y ADAPTACIÓN INTEGRAL DE LA FICHA TÉCNICA (MODAL INSTITUCIONAL)
    // ==============================================================================================
    window.openDDFModal = function (row) {
        if (!row) return;

        const numContrato = String(row['N° CONTRATO'] || row['CONVENIO'] || 'S/N').trim();
        const sysState = (typeof getSystemState === 'function')
            ? getSystemState(row['ESTADO CONVENIO'] || row['ESTADO'])
            : { hex: '#0B5640', badgeClass: 'bg-emerald-100 text-emerald-800', label: row['ESTADO'] || 'EN EJECUCIÓN' };

        // 1. Banda de estado y cabecera
        const bandEl = document.getElementById('modal-state-band');
        if (bandEl) bandEl.style.background = sysState.hex || '#0B5640';

        const badgeEl = document.getElementById('modal-badge');
        if (badgeEl) {
            badgeEl.className = `badge-estado ${sysState.badgeClass || 'bg-emerald-100 text-emerald-800'}`;
            badgeEl.textContent = sysState.label || row['ESTADO'] || 'EN EJECUCIÓN';
        }

        const titleEl = document.getElementById('modal-title');
        if (titleEl) titleEl.textContent = `Contrato N° ${numContrato}`;

        const subEl = document.getElementById('modal-subtitle');
        if (subEl) {
            const muni = row['MUNICIPIO'] || 'Sin municipio';
            const subr = row['SUBREGION'] || 'Sin subregión';
            const vig = row['VIGENCIA'] || '-';
            const tipo = row['TIPO DE CONTRATO'] || 'Sin tipo';
            subEl.textContent = `${muni} · ${subr} · ${tipo} · Vigencia ${vig}`;
        }

        // Enlazar botón Exportar Ficha PDF con la generación profesional
        const btnPdf = document.getElementById('btn-export-pdf');
        if (btnPdf) {
            btnPdf.onclick = (e) => {
                e.preventDefault();
                window.generateProfessionalPDF(row);
            };
        }

        // 2. Progreso Físico y Financiero
        const pf = Number(row['EJECUCIÓN FÍSICA'] || row['FISICO_NORM'] || 0);
        const pfn = Number(row['EJECUCIÓN FINANCIERA'] || row['FINANCIERO_NORM'] || 0);
        const txtFis = document.getElementById('mod-txt-fisico');
        if (txtFis) txtFis.textContent = pf.toFixed(1) + '%';
        const barFis = document.getElementById('mod-bar-fisico');
        if (barFis) barFis.style.width = Math.min(100, Math.max(0, pf)) + '%';

        const txtFin = document.getElementById('mod-txt-financiero');
        if (txtFin) txtFin.textContent = pfn.toFixed(1) + '%';
        const barFin = document.getElementById('mod-bar-financiero');
        if (barFin) barFin.style.width = Math.min(100, Math.max(0, pfn)) + '%';

        // 3. Alcance y Ejecución exclusivamente en Km y Metros (CERO m2)
        let alcKm = window.parseNumClean(row['ALCANCE (KM)'] || row['ALCANCE']);
        if (alcKm === 0) {
            const alcM = window.parseNumClean(row['ALCANCE (M)'] || row['LONGITUD CONTRATADA']);
            if (alcM > 0) alcKm = alcM / 1000;
        }
        if (alcKm === 0) {
            alcKm = (window.parseNumClean(row['MANTENIDA (S)']) || 0) +
                (window.parseNumClean(row['MEJORADA (S)']) || 0) +
                (window.parseNumClean(row['MANTENIDA (T)']) || 0) +
                (window.parseNumClean(row['MEJORADA (T)']) || 0);
        }

        let ejeKm = window.parseNumClean(row['ALCANCE EJECUTADO (KM)'] || row['ALCANCE EJECUTADO']);
        if (ejeKm === 0) {
            const ejeM = window.parseNumClean(row['LONGITUD EJECUTADA'] || row['LONGITUD EJECUTADA CUATRENIO']);
            if (ejeM > 0) ejeKm = ejeM / 1000;
        }
        if (ejeKm === 0 && alcKm > 0 && pf > 0) {
            ejeKm = alcKm * (pf / 100);
        }

        const elAlc = document.getElementById('mod-alcance');
        if (elAlc) {
            elAlc.textContent = alcKm > 0
                ? `${alcKm.toFixed(2)} km (${Math.round(alcKm * 1000).toLocaleString('es-CO')} m)`
                : 'Por definir en km';
        }

        const elEje = document.getElementById('mod-ejecutado');
        const elEjeSub = document.getElementById('mod-ejecutado-sub');
        if (elEje) {
            elEje.textContent = ejeKm > 0
                ? `${ejeKm.toFixed(2)} km (${Math.round(ejeKm * 1000).toLocaleString('es-CO')} m)`
                : (alcKm > 0 ? '0.00 km' : 'En seguimiento');
        }
        if (elEjeSub) {
            elEjeSub.textContent = alcKm > 0 ? `${((ejeKm / alcKm) * 100).toFixed(1)}% ejecutado` : 'En progreso';
        }

        // 4. Información Contractual y Territorial
        const setTxt = (id, val, fallback = '-') => {
            const el = document.getElementById(id);
            if (el) el.textContent = val ? String(val).trim() : fallback;
        };

        setTxt('mod-tipo-contrato', row['TIPO DE CONTRATO'], 'CONTRATO DE OBRA');
        setTxt('mod-clasificacion', row['CLASIFICACIÓN'] || row['CLASIFICACION'] || (row['CLASIFICACIÓN DEL PADRE'] ? `${row['CLASIFICACIÓN DEL PADRE']} (del contrato padre)` : ''));
        setTxt('mod-fuente-financiacion', row['FUENTE DE FINANCIACIÓN'] || 'RECURSOS PROPIOS');
        setTxt('mod-territorio', `${row['SUBREGION'] || '-'} / ${row['MUNICIPIO'] || '-'}`);
        setTxt('mod-contratista', row['CONTRATISTA'], 'Por definir');

        const confPluralEl = document.getElementById('mod-conformacion-plural');
        if (confPluralEl) {
            const conf = String(row['CONFORMACIÓN CONTRATISTA PLURAL'] || row['CONFORMACION CONTRATISTA PLURAL'] || '').trim();
            if (conf) {
                confPluralEl.textContent = `Conformación Plural: ${conf}`;
                confPluralEl.classList.remove('hidden');
            } else {
                confPluralEl.classList.add('hidden');
            }
        }

        setTxt('mod-supervisor', row['SUPERVISOR'], 'Por definir');
        setTxt('mod-supervisor-apoyo', row['SUPERVISOR DE APOYO'], 'N/A');
        setTxt('mod-via', row['VIA_PRIORIZADA'] || row['DESCRIPCIÓN'], 'Sin dato');

        const objEl = document.getElementById('mod-objeto');
        if (objEl) {
            objEl.textContent = row['OBJETO'] || row['DESCRIPCIÓN'] || 'Sin descripción u objeto definido en el sistema.';
        }

        // 5. Estructura Financiera y Actas de Pago
        const valInicial = window.parseNumClean(row['VALOR INICIAL']);
        const valAdiciones = window.parseNumClean(row['VALOR TOTAL ADICIONES']);
        const cantAdic = parseInt(row['CANTIDAD DE ADICIONES']) || 0;
        let valTotal = window.parseNumClean(row['VALOR TOTAL '] || row['VALOR TOTAL']);
        if (valTotal === 0 && (valInicial > 0 || valAdiciones > 0)) {
            valTotal = valInicial + valAdiciones;
        }

        const aporteDepto = window.parseNumClean(row['APORTE DEPARTAMENTO']) || valTotal;
        const aporteMun = window.parseNumClean(row['APORTE MUNICIPIO']);
        const valActasOtras = window.parseNumClean(row['VALOR ACTAS OTRAS VIGENCIAS']);
        const valActas2024 = window.parseNumClean(row['VALOR ACTAS 2024']);
        const valActas2025 = window.parseNumClean(row['VALOR ACTAS 2025']);

        let valTotalPagado = window.parseNumClean(row['VALOR TOTAL PAGADO']);
        if (valTotalPagado === 0 && (valActasOtras > 0 || valActas2024 > 0 || valActas2025 > 0)) {
            valTotalPagado = valActasOtras + valActas2024 + valActas2025;
        }

        let diferencia = window.parseNumClean(row['DIFERENCIA']);
        if (diferencia === 0 && valTotal > 0) {
            diferencia = Math.max(0, valTotal - valTotalPagado);
        }

        // Si el Sheet no trae valor inicial ni adiciones (p. ej. derivados con solo valor total), no mostrar $0
        const sinDesglose = valInicial === 0 && valAdiciones === 0 && valTotal > 0;
        setTxt('mod-val-inicial', sinDesglose ? 'Sin dato' : window.formatCOP(valInicial));
        setTxt('mod-val-adiciones', sinDesglose ? 'Sin dato' : window.formatCOP(valAdiciones));
        setTxt('mod-cant-adiciones', sinDesglose ? 'El informe solo trae el valor total' : `${cantAdic} adición${cantAdic === 1 ? '' : 'es'}`);
        setTxt('mod-valor-total', window.formatCOP(valTotal));
        setTxt('mod-aporte-depto', window.formatCOP(aporteDepto));
        setTxt('mod-aporte-mun', window.formatCOP(aporteMun));
        setTxt('mod-actas-otras', window.formatCOP(valActasOtras));
        setTxt('mod-actas-2024', window.formatCOP(valActas2024));
        setTxt('mod-actas-2025', window.formatCOP(valActas2025));
        setTxt('mod-total-pagado', window.formatCOP(valTotalPagado));
        setTxt('mod-saldo-diferencia', window.formatCOP(diferencia));

        const ctaIdea = String(row['CUENTA IDEA'] || '').trim();
        const estCta = String(row['ESTADO DE CUENTA IDEA'] || row['ESTADO CUENTA IDEA'] || '').trim();
        setTxt('mod-cuenta-idea', ctaIdea ? `${ctaIdea} ${estCta ? '(' + estCta + ')' : ''}` : 'No registra cuenta IDEA');

        // Desglose de adiciones 1 a 8
        const adicListEl = document.getElementById('mod-desglose-adiciones');
        const boxAdicEl = document.getElementById('mod-box-adiciones');
        if (adicListEl && boxAdicEl) {
            adicListEl.innerHTML = '';
            const itemsAdic = [];
            for (let i = 1; i <= 8; i++) {
                const v = window.parseNumClean(row[`ADICIÓN ${i}`] || row[`ADICION ${i}`]);
                if (v > 0) {
                    itemsAdic.push(`Adición ${i}: ${window.formatCOP(v)}`);
                }
            }
            if (itemsAdic.length > 0) {
                adicListEl.innerHTML = itemsAdic.map(item => `<div>• ${item}</div>`).join('');
                boxAdicEl.classList.remove('hidden');
            } else {
                boxAdicEl.classList.add('hidden');
            }
        }

        // 6. Novedades, Plazos y Modificaciones
        setTxt('mod-suscripcion', row['FECHA DE SUSCRIPCIÓN DEL CONTRATO'] || row['FECHA DE SUSCRIPCION']);
        setTxt('mod-inicio', row['FECHA INICIO'] || row['FECHA DE ACTA DE INICIO']);
        const plazoIni = row['PLAZO INCIAL (MESES)'] || row['PLAZO INICIAL (MESES)'] || row['PLAZO INICIAL'] || 0;
        setTxt('mod-plazo-inicial', `${plazoIni} Meses`);
        setTxt('mod-terminacion-inicial', row['FECHA DE TERMINACIÓN INICIAL'] || row['FECHA DE TERMINACION INICIAL']);
        setTxt('mod-fecha-fin', row['FECHA FIN '] || row['FECHA FIN'] || row['FECHA DE TERMINACION']);
        setTxt('mod-fecha-liquidacion', row['FECHA DE LIQUIDACIÓN'] || row['FECHA DE LIQUIDACION'] || 'Pendiente');

        // Prórrogas
        const prorrogasTxt = String(row['PRÓRROGAS'] || row['PRORROGAS'] || '').trim();
        const perProrroga = String(row['INICIO - FIN PRÓRROGA'] || row['INICIO - FIN PRORROGA'] || '').trim();
        const maxProrroga = String(row['FECHA MÁXIMA PRÓRROGA'] || row['FECHA MAXIMA PRORROGA'] || '').trim();
        setTxt('mod-prorrogas-badge', prorrogasTxt || 'Sin prórrogas');
        const detProrroga = [];
        if (prorrogasTxt) detProrroga.push(`Tiempo: ${prorrogasTxt}`);
        if (perProrroga) detProrroga.push(`Período: ${perProrroga}`);
        if (maxProrroga) detProrroga.push(`Fecha Máxima: ${maxProrroga}`);
        setTxt('mod-prorrogas-detalle', detProrroga.length > 0 ? detProrroga.join(' · ') : 'Sin prórrogas registradas en el contrato.');

        // Suspensiones
        const suspTxt = String(row['SUSPENSIONES'] || '').trim();
        const iniSusp = String(row['FECHA INICIO DE SUSPENSIÓN'] || row['FECHA INICIO DE SUSPENSION'] || '').trim();
        const finSusp = String(row['FECHA FIN DE SUSPENSIÓN'] || row['FECHA FIN DE SUSPENSION'] || '').trim();
        setTxt('mod-suspensiones-badge', suspTxt || 'Sin suspensiones');
        const detSusp = [];
        if (suspTxt) detSusp.push(`Detalle: ${suspTxt}`);
        if (iniSusp) detSusp.push(`Inicio: ${iniSusp}`);
        if (finSusp) detSusp.push(`Fin: ${finSusp}`);
        setTxt('mod-suspensiones-detalle', detSusp.length > 0 ? detSusp.join(' · ') : 'Sin suspensiones reportadas.');

        // NFT / Reanudación
        const nftTxt = String(row['FECHA DE REANUDACIÓN / NUEVA FECHA DE TERMINACIÓN (NFT)'] || row['NUEVA FECHA DE TERMINACION'] || '').trim();
        setTxt('mod-reanudacion-nft', nftTxt || 'Sin modificaciones (rige fecha inicial)');
        setTxt('mod-revision-plazo', row['REVISIÓN DE PLAZO'] || 'Al día');

        // 7. Observaciones Completas desde Google Sheets
        const setObs = (id, val, fallback = 'Sin registros.') => {
            const el = document.getElementById(id);
            if (el) {
                const s = String(val || '').trim();
                el.innerHTML = s ? s.replace(/\n/g, '<br>') : `<span class="italic text-slate-400">${fallback}</span>`;
            }
        };

        setObs('mod-obs-tecnicas', row['OBSERVACIONES  TÉCNICAS'] || row['OBSERVACIONES TÉCNICAS'], 'Sin observaciones técnicas reportadas a la fecha.');
        setObs('mod-obs-ambientales', row['OBSERVACIONES AMBIENTALES'], 'Sin observaciones ambientales reportadas.');
        setObs('mod-obs-admin-jur-fin', row['OBSERVACIONES ADMINISTRATIVAS, JURIDICAS Y FINANCIERAS'] || row['OBSERVACIONES ADMINISTRATIVAS'], 'Sin observaciones administrativas o jurídicas.');
        setObs('mod-obs-regalias', row['OBSERVACIONES REGALÍAS'], 'No aplica');
        setObs('mod-obs-sociales', row['OBSERVACIONES SOCIALES'], 'Sin registro');
        setObs('mod-obs-prediales', row['OBSERVACIONES PREDIALES'], 'Sin registro');
        setObs('mod-actividades-ejecucion', row['ACTIVIDADES EN EJECUCIÓN'] || row['ACTIVIDADES EN EJECUCION'], 'En desarrollo');

        const semBadge = document.getElementById('mod-semaforo-badge');
        if (semBadge) {
            const sem = String(row['SEMAFORO'] || row['SEMÁFORO'] || '').trim().toUpperCase();
            if (sem.includes('ROJ') || sem.includes('CRIT') || sem.includes('ALTO')) {
                semBadge.className = 'text-[9px] font-black uppercase px-2 py-0.5 rounded bg-red-100 text-red-800';
                semBadge.textContent = `Semáforo: ${sem || 'Crítico'}`;
            } else if (sem.includes('AMAR') || sem.includes('MED') || sem.includes('ALER')) {
                semBadge.className = 'text-[9px] font-black uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-800';
                semBadge.textContent = `Semáforo: ${sem || 'Alerta'}`;
            } else {
                semBadge.className = 'text-[9px] font-black uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800';
                semBadge.textContent = `Semáforo: ${sem || 'Normal'}`;
            }
        }

        // 8. Mostrar el Modal
        const modalEl = document.getElementById('modal-detalle');
        if (modalEl) modalEl.classList.remove('hidden');
        document.body.style.overflow = 'hidden';

        // 9. Mapa del Contrato y Fotos
        setTimeout(() => {
            if (typeof renderMap === 'function') {
                renderMap(row, 'map', 'map-overlay', 'map-msg', (typeof mapInstance !== 'undefined' ? mapInstance : null), (ni, ng) => {
                    if (typeof mapInstance !== 'undefined') mapInstance = ni;
                    if (typeof currentLayerGroup !== 'undefined') currentLayerGroup = ng;
                });
            }
        }, 250);


        // Limpiar galería fotográfica previa
        const galAntes = document.getElementById('mod-galeria-antes');
        const galDurante = document.getElementById('mod-galeria-durante');
        const galDespues = document.getElementById('mod-galeria-despues');
        const emp = document.getElementById('mod-galeria-empty');
        if (galAntes) galAntes.innerHTML = '';
        if (galDurante) galDurante.innerHTML = '';
        if (galDespues) galDespues.innerHTML = '';
        if (emp) emp.classList.add('hidden');

        // Las fotos salen de assets/fotos/drive_index.json (ver window.renderFotosDrive); ya no se usan archivos locales de ejemplo
        if (false) {
            const photosAntes = [
                { src: './assets/fotos/26OO111B2863/26OO111B2863_ANTES_01_K5-407.jpg', title: 'Foto 01: K5+407', desc: 'Ye a La Bodega - Andes' },
                { src: './assets/fotos/26OO111B2863/26OO111B2863_ANTES_02_K0-431.jpg', title: 'Foto 02: K0+431', desc: 'Ye a La Bodega - Andes' },
                { src: './assets/fotos/26OO111B2863/26OO111B2863_ANTES_03_K6-649.jpg', title: 'Foto 03: K6+649', desc: 'Ye a La Bodega - Andes' },
                { src: './assets/fotos/26OO111B2863/26OO111B2863_ANTES_04_K7-307.jpg', title: 'Foto 04: K7+307', desc: 'Ye a La Bodega - Andes' }
            ];
            photosAntes.forEach((p, idx) => {
                if (galAntes) {
                    const card = document.createElement('div');
                    card.className = 'group relative rounded-lg overflow-hidden border border-slate-700/80 bg-slate-800 shadow-md transition-all hover:border-emerald-500 hover:shadow-lg cursor-pointer';
                    card.innerHTML = `
                        <div class="h-24 w-full overflow-hidden bg-slate-900">
                            <img src="${p.src}" alt="${p.title}" class="w-full h-full object-cover group-hover:scale-105 transition duration-300">
                        </div>
                        <div class="p-1.5 bg-slate-900/90 border-t border-slate-700/50">
                            <span class="block text-[9.5px] font-bold text-slate-200 truncate">${p.title}</span>
                            <span class="block text-[8px] text-slate-400 truncate">${p.desc}</span>
                        </div>
                    `;
                    card.onclick = () => {
                        if (typeof openLightbox === 'function') {
                            window.currentGalleryImages = photosAntes.map(x => x.src);
                            openLightbox(idx);
                        }
                    };
                    galAntes.appendChild(card);
                }
            });

            if (galDurante) {
                galDurante.innerHTML = `<div class="col-span-3 py-3 px-2 text-center rounded-lg bg-slate-800/40 border border-dashed border-slate-700/60 text-[10px] text-slate-400 font-medium"><i class="fa-solid fa-clock-rotate-left mr-1.5 text-amber-500/80"></i>Etapa de obra en calibración de estudios y diseño.</div>`;
            }
            if (galDespues) {
                galDespues.innerHTML = `<div class="col-span-3 py-3 px-2 text-center rounded-lg bg-slate-800/40 border border-dashed border-slate-700/60 text-[10px] text-slate-400 font-medium"><i class="fa-solid fa-flag-checkered mr-1.5 text-slate-500"></i>Pendiente de ejecución de obra y liquidación final.</div>`;
            }
        } else if (typeof getConvenioPhotosData === 'function') {
            const photoData = getConvenioPhotosData(numContrato);
            if (photoData && photoData.total > 0) {
                if (photoData.antes && galAntes) photoData.antes.forEach(u => typeof addPhotoToGallery === 'function' ? addPhotoToGallery(u, 'Antes', galAntes) : null);
                if (photoData.durante && galDurante) photoData.durante.forEach(u => typeof addPhotoToGallery === 'function' ? addPhotoToGallery(u, 'Durante', galDurante) : null);
                if (photoData.despues && galDespues) photoData.despues.forEach(u => typeof addPhotoToGallery === 'function' ? addPhotoToGallery(u, 'Después', galDespues) : null);
            }
        }
    };

    // Reporte consolidado especializado (Mantenimientos / Estabilización)


    // Reporte consolidado especializado (Mantenimientos / Estabilización)
    window.exportSpecializedReport = function (titulo, dataRows) {
        if (!dataRows || dataRows.length === 0) {
            alert(`No hay registros de ${titulo} para exportar.`);
            return;
        }

        try {
            let totalVal = 0;
            dataRows.forEach(r => totalVal += window.parseNumClean(r['VALOR TOTAL '] || r['VALOR TOTAL']));

            const docDef = {
                pageSize: 'A4',
                pageOrientation: 'landscape',
                pageMargins: [30, 25, 30, 25],
                defaultStyle: { font: 'Poppins', fontSize: 7, color: '#1E293B' },
                header: {
                    margin: [30, 10, 30, 0],
                    text: `GOBERNACIÓN DE ANTIOQUIA · DIRECCIÓN DE DESARROLLO FÍSICO · INFORME ESPECIALIZADO: ${titulo.toUpperCase()}`,
                    fontSize: 7,
                    bold: true,
                    color: '#0B5640'
                },
                footer: (currentPage, pageCount) => ({
                    margin: [30, 10, 30, 0],
                    columns: [
                        { text: `Director: Juan Diego Aguirre Londoño · ${dataRows.length} contratos`, fontSize: 6.5, color: '#94A3B8' },
                        { text: `Página ${currentPage} de ${pageCount}`, alignment: 'right', fontSize: 6.5, color: '#94A3B8' }
                    ]
                }),
                content: [
                    {
                        text: `INFORME ESPECIALIZADO: ${titulo.toUpperCase()}`,
                        fontSize: 13,
                        bold: true,
                        color: '#0B5640',
                        margin: [0, 0, 0, 4]
                    },
                    {
                        text: `Dirección de Desarrollo Físico · Inversión total: ${window.formatCOP(totalVal)} · Registros: ${dataRows.length}`,
                        fontSize: 8,
                        bold: true,
                        color: '#475569',
                        margin: [0, 0, 0, 8]
                    },
                    {
                        table: {
                            headerRows: 1,
                            widths: ['12%', '14%', '12%', '32%', '12%', '9%', '9%'],
                            body: [
                                [
                                    { text: 'N° CONTRATO', bold: true, fillColor: '#0B5640', color: '#FFF' },
                                    { text: 'TIPO / LÍNEA', bold: true, fillColor: '#0B5640', color: '#FFF' },
                                    { text: 'SUBREGIÓN', bold: true, fillColor: '#0B5640', color: '#FFF' },
                                    { text: 'OBJETO CONTRACTUAL', bold: true, fillColor: '#0B5640', color: '#FFF' },
                                    { text: 'VALOR TOTAL', bold: true, fillColor: '#0B5640', color: '#FFF', alignment: 'right' },
                                    { text: 'ESTADO', bold: true, fillColor: '#0B5640', color: '#FFF' },
                                    { text: 'VIGENCIA', bold: true, fillColor: '#0B5640', color: '#FFF' }
                                ],
                                ...dataRows.map(r => [
                                    { text: r['N° CONTRATO'], bold: true },
                                    { text: r['TIPO DE CONTRATO'] || titulo },
                                    { text: r['SUBREGION'] || 'TODAS', bold: true },
                                    { text: (r['OBJETO'] || '').slice(0, 85) + '...' },
                                    { text: window.formatCOP(r['VALOR TOTAL']), alignment: 'right', bold: true },
                                    { text: r['ESTADO'] },
                                    { text: r['VIGENCIA'] }
                                ])
                            ]
                        },
                        layout: {
                            hLineWidth: () => 0.4,
                            vLineWidth: () => 0.4,
                            hLineColor: () => '#E2E8F0',
                            vLineColor: () => '#E2E8F0'
                        }
                    }
                ]
            };

            pdfMake.createPdf(docDef).download(`Informe_${titulo.replace(/\s+/g, '_')}_DDF.pdf`);
        } catch (e) {
            console.error('[DDF] Error exportando reporte especializado:', e);
            alert('Error exportando reporte PDF.');
        }
    };

    // Auto-arranque al cargar el DOM: hidratación instantánea inmediata y sincronización en segundo plano
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            console.info('[DDF] Inicializando carga automática de datos...');
            window.hydrateFromBundle();
            window.loadExcelFile();
        });
    } else {
        console.info('[DDF] DOM listo, hidratando datos de inmediato...');
        window.hydrateFromBundle();
        window.loadExcelFile();
    }

})();

/**
 * ==============================================================================================
 * CONTRATOS DERIVADOS
 * La columna DERIVADO del Sheet trae el N° del contrato padre (vacía = contrato principal).
 * - Filtro "Contratos": Principales (por defecto) / Solo derivados / Todos.
 *   Por defecto los totales excluyen los derivados, porque el valor del mandato padre ya los cubre.
 * - Tabla: etiqueta "Derivado de X" o "N derivados".
 * - Ficha: lista de derivados del padre (con sumas) o enlace al padre desde el derivado.
 * ==============================================================================================
 */
(function () {
    const norm = (v) => String(v || '').trim();
    const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const money = (n) => (typeof formatCurrency === 'function') ? formatCurrency(n) : ('$ ' + Math.round(Number(n) || 0).toLocaleString('es-CO'));

    // Une padres e hijos sobre las filas ya procesadas (no modifica los datos del Sheet)
    window.enlazarDerivados = function (rows) {
        if (!Array.isArray(rows)) return rows;
        const porNumero = {};
        rows.forEach(r => { porNumero[norm(r['N° CONTRATO'])] = r; });
        rows.forEach(r => {
            r['DERIVADO DE'] = norm(r['DERIVADO DE']);
            r['ES_DERIVADO'] = r['DERIVADO DE'] ? 'SÍ' : 'NO';
            r['N° DERIVADOS'] = 0;
            r['VALOR DERIVADOS'] = 0;
        });
        rows.forEach(r => {
            if (!r['DERIVADO DE']) return;
            const padre = porNumero[r['DERIVADO DE']];
            if (padre) {
                padre['N° DERIVADOS'] += 1;
                padre['VALOR DERIVADOS'] += Number(r['VALOR TOTAL']) || 0;
                r['PADRE ENCONTRADO'] = 'SÍ';
                r['CLASIFICACIÓN DEL PADRE'] = padre['CLASIFICACIÓN'] || '';
            } else {
                r['PADRE ENCONTRADO'] = 'NO';
                console.warn(`[DDF] Derivado ${r['N° CONTRATO']}: el contrato padre ${r['DERIVADO DE']} no está en CONSOLIDADO.`);
            }
        });
        // Coherencia con la columna DERIVADO (SI/NO) de CONSOLIDADO
        rows.forEach(r => {
            const marca = norm(r['TIENE DERIVADOS (SHEET)']).toUpperCase();
            if (!marca || r['DERIVADO DE']) return;
            const tiene = r['N° DERIVADOS'] > 0;
            if ((marca === 'SI' || marca === 'SÍ') !== tiene) {
                console.warn(`[DDF] ${r['N° CONTRATO']}: DERIVADO = ${marca} en CONSOLIDADO, pero tiene ${r['N° DERIVADOS']} derivados en CONTRATOS DERIVADOS.`);
            }
        });
        return rows;
    };

    window.getDerivadoMode = function () {
        const el = document.getElementById('filter-derivados');
        return (el && el.value) ? el.value : 'principales';
    };

    window.matchDerivadoMode = function (row, contratosSeleccionados) {
        // Si el usuario eligió contratos puntuales, se muestran sin importar el modo
        if (Array.isArray(contratosSeleccionados) && contratosSeleccionados.length > 0) return true;
        const mode = window.getDerivadoMode();
        const esDerivado = norm(row['DERIVADO DE']) !== '';
        if (mode === 'derivados') return esDerivado;
        if (mode === 'todos') return true;
        return !esDerivado;
    };

    // Re-enlaza también los datos que llegan desde el respaldo empaquetado
    const _hydrate = window.hydrateFromBundle;
    if (typeof _hydrate === 'function') {
        window.hydrateFromBundle = function () {
            if (Array.isArray(window.DDF_BUNDLED_DATA)) window.enlazarDerivados(window.DDF_BUNDLED_DATA);
            return _hydrate.apply(this, arguments);
        };
    }

    // Etiquetas en la tabla principal
    function decorarTabla() {
        const tbody = document.getElementById('table-body');
        if (!tbody) return;
        const idx = {};
        (window.rawData || []).forEach(r => { idx[norm(r['CONVENIO'])] = r; });
        tbody.querySelectorAll('tr[onclick]').forEach(tr => {
            const m = (tr.getAttribute('onclick') || '').match(/showSummaryCard\('([^']*)'\)/);
            if (!m) return;
            const row = idx[norm(m[1])];
            const cell = tr.querySelector('td div');
            if (!row || !cell || cell.querySelector('.ddf-deriv-tag')) return;
            let html = '';
            if (row['DERIVADO DE']) {
                html = `<span class="ddf-deriv-tag" title="${esc(row['OBSERVACIÓN DERIVADO'] || '')}" style="margin-left:6px;font-size:9px;font-weight:800;padding:2px 6px;border-radius:999px;background:#FEF3C7;color:#92400E;white-space:nowrap;">Derivado de ${esc(row['DERIVADO DE'])}</span>`;
            } else if (row['N° DERIVADOS'] > 0) {
                html = `<span class="ddf-deriv-tag" style="margin-left:6px;font-size:9px;font-weight:800;padding:2px 6px;border-radius:999px;background:#E0F2FE;color:#075985;white-space:nowrap;">${row['N° DERIVADOS']} derivado${row['N° DERIVADOS'] > 1 ? 's' : ''}</span>`;
            }
            if (html) cell.insertAdjacentHTML('beforeend', html);
        });
    }
    const _renderTable = window.renderTable;
    if (typeof _renderTable === 'function') {
        window.renderTable = function () {
            const out = _renderTable.apply(this, arguments);
            try { decorarTabla(); } catch (e) { console.warn('[DDF] Etiquetas de derivados:', e); }
            return out;
        };
    }

    // Bloque de derivados en la ficha del contrato
    window.renderDerivadosEnFicha = function (row) {
        const old = document.getElementById('mod-derivados-block');
        if (old) old.remove();
        if (!row) return;
        const objetoEl = document.getElementById('mod-objeto');
        if (!objetoEl) return;
        const num = norm(row['N° CONTRATO'] || row['CONVENIO']);
        const hijos = (window.rawData || []).filter(r => norm(r['DERIVADO DE']) === num);
        let html = '';

        if (row['DERIVADO DE']) {
            const padre = (window.rawData || []).find(r => norm(r['N° CONTRATO']) === norm(row['DERIVADO DE']));
            html = `
                <div class="text-[10px] font-black uppercase tracking-wider text-amber-800 mb-1">Contrato derivado</div>
                <div class="text-xs text-slate-800">Derivado del contrato
                    ${padre ? `<a href="#" id="ddf-ir-padre" class="font-black text-emerald-800 underline">${esc(row['DERIVADO DE'])}</a>` : `<b>${esc(row['DERIVADO DE'])}</b> <span class="text-red-700">(no está en la base)</span>`}
                    ${padre ? ` · ${esc(padre['CONTRATISTA'] || '')}` : ''}
                </div>
                ${row['OBSERVACIÓN DERIVADO'] ? `<div class="mt-1 text-[10px] text-slate-500">${esc(row['OBSERVACIÓN DERIVADO'])}</div>` : ''}`;
            setTimeout(() => {
                const a = document.getElementById('ddf-ir-padre');
                if (a && padre) a.onclick = (e) => { e.preventDefault(); window.openModal ? window.openModal(padre) : window.openDDFModal(padre); };
            }, 0);
        } else if (hijos.length > 0) {
            const suma = hijos.reduce((s, h) => s + (Number(h['VALOR TOTAL']) || 0), 0);
            const sinValor = hijos.filter(h => !(Number(h['VALOR TOTAL']) > 0)).length;
            const valorPadre = Number(row['VALOR TOTAL']) || 0;
            const grid = 'display:grid;grid-template-columns:120px 90px 1fr 120px 60px;gap:8px;align-items:center;padding:4px 0;';
            const filas = hijos.map((h, i) => `
                <div data-ddf-hijo="${i}" style="${grid}border-top:1px solid #E2E8F0;cursor:pointer;" title="Abrir ficha del derivado">
                    <span style="font-weight:800;color:#0F172A;white-space:nowrap;">${esc(h['N° CONTRATO'])}</span>
                    <span>${esc(h['TIPO DE CONTRATO'])}</span>
                    <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${esc(h['CONTRATISTA'])}">${esc(h['CONTRATISTA'])}</span>
                    <span style="text-align:right;white-space:nowrap;">${Number(h['VALOR TOTAL']) > 0 ? money(h['VALOR TOTAL']) : 'Sin dato'}</span>
                    <span style="text-align:right;white-space:nowrap;">${Number(h['EJECUCIÓN FÍSICA']) > 0 ? Number(h['EJECUCIÓN FÍSICA']).toFixed(1) + '%' : 'Sin dato'}</span>
                </div>`).join('');
            html = `
                <div class="text-[10px] font-black uppercase tracking-wider text-sky-800 mb-1">Contratos derivados (${hijos.length})</div>
                <div style="overflow-x:auto;font-size:10px;color:#334155;"><div style="min-width:520px;">
                    <div style="${grid}color:#94A3B8;text-transform:uppercase;font-weight:800;"><span>N°</span><span>Tipo</span><span>Contratista</span><span style="text-align:right;">Valor</span><span style="text-align:right;">Físico</span></div>
                    ${filas}
                </div></div>
                <div class="mt-2 text-[10px] text-slate-600">
                    Suma de valores de los derivados: <b>${money(suma)}</b>${sinValor ? ` (${sinValor} sin valor en el informe)` : ''}
                    ${valorPadre > 0 ? ` · ${(suma / valorPadre * 100).toFixed(1)}% del valor del contrato padre (${money(valorPadre)})` : ''}
                </div>`;
            setTimeout(() => {
                document.querySelectorAll('[data-ddf-hijo]').forEach(tr => {
                    tr.onclick = () => { const h = hijos[Number(tr.dataset.ddfHijo)]; if (h) (window.openModal || window.openDDFModal)(h); };
                });
            }, 0);
        } else {
            return;
        }

        const block = document.createElement('div');
        block.id = 'mod-derivados-block';
        block.className = 'mt-3 p-3 rounded-xl border ' + (row['DERIVADO DE'] ? 'border-amber-200 bg-amber-50' : 'border-sky-200 bg-sky-50');
        block.innerHTML = html;
        objetoEl.insertAdjacentElement('afterend', block);
    };

    // Fotos desde assets/fotos/drive_index.json: { "<N° contrato>": { carpeta_drive, antes: [urls], durante: [...], despues: [...] } }
    let _indiceFotos = null;
    window.cargarIndiceFotos = async function () {
        if (_indiceFotos) return _indiceFotos;
        try {
            const r = await fetch('./assets/fotos/drive_index.json', { cache: 'no-cache' });
            _indiceFotos = r.ok ? await r.json() : {};
        } catch (e) { _indiceFotos = {}; }
        return _indiceFotos;
    };
    window.renderFotosDrive = async function (row) {
        const num = norm(row && (row['N° CONTRATO'] || row['CONVENIO']));
        const idx = await window.cargarIndiceFotos();
        const actual = document.getElementById('modal-title');
        if (!actual || !actual.textContent.includes(num)) return; // el usuario ya abrió otra ficha
        const data = idx[num];
        const link = document.getElementById('mod-link-drive-folder');
        if (link) {
            if (data && data.carpeta_drive) { link.href = `https://drive.google.com/drive/folders/${data.carpeta_drive}`; link.style.display = ''; }
            else { link.style.display = 'none'; }
        }
        if (!data) return;
        const etapas = [['antes', 'Antes', 'mod-galeria-antes'], ['durante', 'Durante', 'mod-galeria-durante'], ['despues', 'Después', 'mod-galeria-despues']];
        etapas.forEach(([k, etiqueta, id]) => {
            const gal = document.getElementById(id);
            const urls = Array.isArray(data[k]) ? data[k] : [];
            if (!gal || urls.length === 0) return;
            gal.innerHTML = '';
            urls.forEach((src, i) => {
                const card = document.createElement('div');
                card.className = 'group relative rounded-lg overflow-hidden border border-slate-700/80 bg-slate-800 shadow-md transition-all hover:border-emerald-500 hover:shadow-lg cursor-pointer';
                card.innerHTML = `
                    <div class="h-24 w-full overflow-hidden bg-slate-900">
                        <img src="${esc(src)}" alt="${etiqueta} ${i + 1}" loading="lazy" referrerpolicy="no-referrer" class="w-full h-full object-cover group-hover:scale-105 transition duration-300">
                    </div>
                    <div class="p-1.5 bg-slate-900/90 border-t border-slate-700/50">
                        <span class="block text-[9.5px] font-bold text-slate-200 truncate">${etiqueta} · Foto ${i + 1} de ${urls.length}</span>
                    </div>`;
                card.onclick = () => {
                    if (typeof openLightbox === 'function' && typeof currentGalleryImages !== 'undefined') { currentGalleryImages = urls.slice(); openLightbox(i); }
                    else window.open(src, '_blank');
                };
                gal.appendChild(card);
            });
        });
        const emp = document.getElementById('mod-galeria-empty');
        if (emp) emp.classList.add('hidden');
    };

    // Mapas: assets/mapas/index.json lista los contratos que tienen archivo ({ "<N°>": ["kmz","kml"] }).
    // Así no se piden .kmz/.kml/.geojson de contratos sin mapa (evita cientos de errores 404 al cargar).
    let _indiceMapasPromesa = null;
    function cargarIndiceMapas() {
        if (!_indiceMapasPromesa) {
            _indiceMapasPromesa = fetch('./assets/mapas/index.json', { cache: 'no-cache' })
                .then(r => r.ok ? r.json() : null)
                .catch(() => null);
        }
        return _indiceMapasPromesa;
    }
    window.cargarIndiceMapas = cargarIndiceMapas;
    const _loadMapData = window.loadMapData;
    if (typeof _loadMapData === 'function') {
        window.loadMapData = async function (num) {
            const idx = await cargarIndiceMapas();
            const n = norm(num);
            if (!idx || !n) return _loadMapData.apply(this, arguments);
            if (!Object.prototype.hasOwnProperty.call(idx, n)) return null; // sin mapa en el repo
            const exts = idx[n] || [];
            // Si no hay .kmz, pedir directamente el formato que existe (evita el 404 del .kmz)
            if (!exts.includes('kmz') && (exts.includes('kml') || exts.includes('geojson'))) {
                try {
                    if (typeof globalRawMapDataCache !== 'undefined' && globalRawMapDataCache[n] !== undefined) return globalRawMapDataCache[n];
                    const ext = exts.includes('kml') ? 'kml' : 'geojson';
                    const r = await fetch(`./assets/mapas/${n}.${ext}`);
                    if (r.ok) {
                        const res = ext === 'kml' ? { type: 'kml', data: await r.text() } : { type: 'geojson', data: await r.json() };
                        if (typeof globalRawMapDataCache !== 'undefined') globalRawMapDataCache[n] = res;
                        return res;
                    }
                } catch (e) { /* si falla, se usa la carga original */ }
            }
            return _loadMapData.apply(this, arguments);
        };
    }

    const _openDDF = window.openDDFModal;
    if (typeof _openDDF === 'function') {
        window.openDDFModal = function (row) {
            const out = _openDDF.apply(this, arguments);
            try { window.renderDerivadosEnFicha(row); } catch (e) { console.warn('[DDF] Ficha de derivados:', e); }
            window.renderFotosDrive(row).catch(e => console.warn('[DDF] Fotos de Drive:', e));
            return out;
        };
    }
})();
