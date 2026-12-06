/**
 * Calculadora de Déficit y Volumen Calórico
 * Lógica fisiológica y sincronización reactiva de interfaz en español
 */

(function () {
  'use strict';

  const DEFAULTS = {
    sex: 'male',
    age: 28,
    height: 175,
    weight: 74,
    activity: 1.55,
    goal: 'deficit',
    intensity: 'moderate',
    formula: 'mifflin'
  };

  const ACTIVITY_DESCRIPTIONS = {
    '1.2': 'Trabajo sedentario o de escritorio, caminatas mínimas y sin entrenamiento estructurado.',
    '1.375': 'Actividad diaria ligera junto con caminatas o sesiones suaves de 1 a 3 días por semana.',
    '1.55': 'Incluye actividades cotidianas más sesiones de fuerza o cardio moderado de 3 a 5 veces por semana.',
    '1.725': 'Entrenamiento exigente de fuerza o resistencia de 6 a 7 días por semana o estilo de vida muy activo.',
    '1.9': 'Atletas con doble sesión diaria o empleos de alta demanda física sostenida.'
  };

  const GOAL_PROTOCOLS = {
    deficit: {
      title: 'Ritmo del déficit calórico',
      levels: {
        mild: { pct: -0.12, label: 'Ligero', sub: '−12% kcal', kicker: 'Objetivo: Déficit Calórico Ligero' },
        moderate: { pct: -0.20, label: 'Moderado (Ideal)', sub: '−20% kcal', kicker: 'Objetivo: Déficit Calórico Moderado' },
        aggressive: { pct: -0.25, label: 'Avanzado', sub: '−25% kcal', kicker: 'Objetivo: Déficit Calórico Avanzado' }
      }
    },
    maintenance: {
      title: 'Equilibrio energético',
      kicker: 'Objetivo: Mantenimiento y Recomposición'
    },
    surplus: {
      title: 'Ritmo del volumen calórico',
      levels: {
        mild: { pct: 0.10, label: 'Volumen Limpio', sub: '+10% kcal', kicker: 'Objetivo: Volumen Calórico Limpio' },
        moderate: { pct: 0.15, label: 'Estándar (Ideal)', sub: '+15% kcal', kicker: 'Objetivo: Volumen Calórico Estándar' },
        aggressive: { pct: 0.20, label: 'Intenso', sub: '+20% kcal', kicker: 'Objetivo: Volumen Calórico Intenso' }
      }
    }
  };

  const state = { ...DEFAULTS };

  // Referencias al DOM
  const el = {
    root: document.documentElement,
    selectFormula: document.getElementById('select-formula'),
    activeFormulaBadge: document.getElementById('active-formula-badge'),
    btnReset: document.getElementById('btn-reset'),

    sexMale: document.getElementById('sex-male'),
    sexFemale: document.getElementById('sex-female'),
    subMale: document.getElementById('sub-male'),
    subFemale: document.getElementById('sub-female'),
    hintSex: document.getElementById('hint-sex'),

    sliderAge: document.getElementById('slider-age'),
    inputAge: document.getElementById('input-age'),

    sliderHeight: document.getElementById('slider-height'),
    inputHeight: document.getElementById('input-height'),

    sliderWeight: document.getElementById('slider-weight'),
    inputWeight: document.getElementById('input-weight'),
    hintBmi: document.getElementById('hint-bmi'),

    selectActivity: document.getElementById('select-activity'),
    hintActivityMult: document.getElementById('hint-activity-mult'),
    activityDescription: document.getElementById('activity-description'),

    goalBtns: document.querySelectorAll('[data-goal-btn]'),
    intensityContainer: document.getElementById('intensity-container'),
    intensityTitle: document.getElementById('intensity-title'),
    intensityPctBadge: document.getElementById('intensity-pct-badge'),
    intensityBtns: document.querySelectorAll('[data-intensity]'),
    labelMild: document.getElementById('label-mild'),
    subMild: document.getElementById('sub-mild'),
    labelModerate: document.getElementById('label-moderate'),
    subModerate: document.getElementById('sub-moderate'),
    labelAggressive: document.getElementById('label-aggressive'),
    subAggressive: document.getElementById('sub-aggressive'),

    heroGoalKicker: document.getElementById('hero-goal-kicker'),
    outTargetKcal: document.getElementById('out-target-kcal'),
    outDeltaSummary: document.getElementById('out-delta-summary'),
    outWeeklyBalance: document.getElementById('out-weekly-balance'),
    outWeeklyRate: document.getElementById('out-weekly-rate'),
    outWater: document.getElementById('out-water'),
    safetyAlert: document.getElementById('safety-alert'),

    cellDeficit: document.getElementById('cell-deficit'),
    cellMaintenance: document.getElementById('cell-maintenance'),
    cellSurplus: document.getElementById('cell-surplus'),
    outBmr: document.getElementById('out-bmr'),
    outRefDeficit: document.getElementById('out-ref-deficit'),
    outTdee: document.getElementById('out-tdee'),
    outRefSurplus: document.getElementById('out-ref-surplus'),

    barProtein: document.getElementById('bar-protein'),
    barCarbs: document.getElementById('bar-carbs'),
    barFat: document.getElementById('bar-fat'),
    pctProtein: document.getElementById('pct-protein'),
    gramsProtein: document.getElementById('grams-protein'),
    kcalProtein: document.getElementById('kcal-protein'),
    pctCarbs: document.getElementById('pct-carbs'),
    gramsCarbs: document.getElementById('grams-carbs'),
    kcalCarbs: document.getElementById('kcal-carbs'),
    pctFat: document.getElementById('pct-fat'),
    gramsFat: document.getElementById('grams-fat'),
    kcalFat: document.getElementById('kcal-fat'),

    bdLabelWeight: document.getElementById('bd-label-weight'),
    bdValWeight: document.getElementById('bd-val-weight'),
    bdLabelHeight: document.getElementById('bd-label-height'),
    bdValHeight: document.getElementById('bd-val-height'),
    bdLabelAge: document.getElementById('bd-label-age'),
    bdValAge: document.getElementById('bd-val-age'),
    bdLabelSex: document.getElementById('bd-label-sex'),
    bdValSex: document.getElementById('bd-val-sex'),

    btnCopyPlan: document.getElementById('btn-copy-plan'),
    copyStatus: document.getElementById('copy-status')
  };

  function formatInt(num) {
    return Math.round(num).toLocaleString('es-ES');
  }

  function formatSignedInt(num) {
    const rounded = Math.round(num);
    if (rounded > 0) return '+' + rounded.toLocaleString('es-ES');
    if (rounded < 0) return '−' + Math.abs(rounded).toLocaleString('es-ES');
    return '0';
  }

  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  /**
   * Calcula la Tasa Metabólica Basal (TMB) desglosada por cada criterio biométrico
   */
  function computeBmrComponents(s) {
    if (s.formula === 'harris') {
      if (s.sex === 'male') {
        const weightPart = 13.397 * s.weight;
        const heightPart = 4.799 * s.height;
        const agePart = -5.677 * s.age;
        const sexPart = 88.362;
        return {
          weightPart,
          heightPart,
          agePart,
          sexPart,
          bmr: weightPart + heightPart + agePart + sexPart
        };
      } else {
        const weightPart = 9.247 * s.weight;
        const heightPart = 3.098 * s.height;
        const agePart = -4.330 * s.age;
        const sexPart = 447.593;
        return {
          weightPart,
          heightPart,
          agePart,
          sexPart,
          bmr: weightPart + heightPart + agePart + sexPart
        };
      }
    }

    // Mifflin-St Jeor (Estándar por defecto)
    const weightPart = 10 * s.weight;
    const heightPart = 6.25 * s.height;
    const agePart = -5 * s.age;
    const sexPart = s.sex === 'male' ? 5 : -161;
    return {
      weightPart,
      heightPart,
      agePart,
      sexPart,
      bmr: weightPart + heightPart + agePart + sexPart
    };
  }

  /**
   * Calcula macronutrientes adaptados al objetivo y peso actual
   */
  function computeMacros(targetKcal, weightKg, goal) {
    const proteinFactor = goal === 'deficit' ? 2.0 : 1.8;
    let proteinGrams = Math.round(weightKg * proteinFactor);
    const maxProteinGrams = Math.floor((targetKcal * 0.38) / 4);
    proteinGrams = Math.min(proteinGrams, maxProteinGrams);
    const proteinKcal = proteinGrams * 4;

    const fatShare = goal === 'deficit' ? 0.26 : goal === 'surplus' ? 0.25 : 0.28;
    const fatGrams = Math.max(Math.round((targetKcal * fatShare) / 9), Math.round(weightKg * 0.65));
    const clampedFatGrams = Math.min(fatGrams, Math.floor(((targetKcal - proteinKcal) * 0.65) / 9));
    const fatKcal = clampedFatGrams * 9;

    const remainingKcal = Math.max(0, targetKcal - proteinKcal - fatKcal);
    const carbGrams = Math.round(remainingKcal / 4);
    const carbKcal = carbGrams * 4;

    const totalMacroKcal = Math.max(1, proteinKcal + carbKcal + fatKcal);
    const pPct = Math.round((proteinKcal / totalMacroKcal) * 100);
    const fPct = Math.round((fatKcal / totalMacroKcal) * 100);
    const cPct = Math.max(0, 100 - pPct - fPct);

    const effectiveGPerKg = (proteinGrams / weightKg).toFixed(1);

    return {
      proteinGrams,
      proteinKcal,
      pPct,
      effectiveGPerKg,
      carbGrams,
      carbKcal,
      cPct,
      fatGrams: clampedFatGrams,
      fatKcal,
      fPct
    };
  }

  function calculateModel() {
    const components = computeBmrComponents(state);
    const bmr = Math.round(components.bmr);
    const tdee = Math.round(components.bmr * state.activity);

    let pctDelta = 0;
    let kicker = GOAL_PROTOCOLS.maintenance.kicker;

    if (state.goal === 'deficit') {
      const level = GOAL_PROTOCOLS.deficit.levels[state.intensity];
      pctDelta = level.pct;
      kicker = level.kicker;
    } else if (state.goal === 'surplus') {
      const level = GOAL_PROTOCOLS.surplus.levels[state.intensity];
      pctDelta = level.pct;
      kicker = level.kicker;
    }

    const targetKcal = Math.round(tdee * (1 + pctDelta));
    const dailyDelta = targetKcal - tdee;
    const weeklyDelta = dailyDelta * 7;
    const weeklyKg = weeklyDelta / 7700;

    const refDeficitPct = state.goal === 'deficit' ? GOAL_PROTOCOLS.deficit.levels[state.intensity].pct : -0.20;
    const refSurplusPct = state.goal === 'surplus' ? GOAL_PROTOCOLS.surplus.levels[state.intensity].pct : 0.15;

    const refDeficitKcal = Math.round(tdee * (1 + refDeficitPct));
    const refSurplusKcal = Math.round(tdee * (1 + refSurplusPct));

    const heightMeters = state.height / 100;
    const bmi = state.weight / (heightMeters * heightMeters);
    const waterLiters = (state.weight * 0.035).toFixed(1);

    const macros = computeMacros(targetKcal, state.weight, state.goal);

    return {
      components,
      bmr,
      tdee,
      pctDelta,
      kicker,
      targetKcal,
      dailyDelta,
      weeklyDelta,
      weeklyKg,
      refDeficitPct,
      refSurplusPct,
      refDeficitKcal,
      refSurplusKcal,
      bmi,
      waterLiters,
      macros
    };
  }

  function render() {
    const data = calculateModel();

    // Tema visual según objetivo
    el.root.setAttribute('data-goal', state.goal);

    // Fórmula activa
    const isHarris = state.formula === 'harris';
    el.activeFormulaBadge.textContent = isHarris ? 'Harris-Benedict Revisada' : 'Mifflin-St Jeor';

    // Sexo e indicadores de constante
    el.sexMale.setAttribute('aria-pressed', String(state.sex === 'male'));
    el.sexFemale.setAttribute('aria-pressed', String(state.sex === 'female'));
    if (isHarris) {
      el.subMale.textContent = 'Base +88.4';
      el.subFemale.textContent = 'Base +447.6';
      el.hintSex.textContent =
        state.sex === 'male' ? 'Constante basal: +88.4 kcal' : 'Constante basal: +447.6 kcal';
    } else {
      el.subMale.textContent = 'Factor +5';
      el.subFemale.textContent = 'Factor −161';
      el.hintSex.textContent =
        state.sex === 'male' ? 'Constante metabólica: +5 kcal' : 'Constante metabólica: −161 kcal';
    }

    // IMC e indicadores laterales de criterios
    el.hintBmi.textContent = `IMC actual: ${data.bmi.toFixed(1)} kg/m²`;
    el.hintActivityMult.textContent = `×${state.activity}`;
    el.activityDescription.textContent =
      ACTIVITY_DESCRIPTIONS[String(state.activity)] || ACTIVITY_DESCRIPTIONS['1.55'];

    // Botones de objetivo
    el.goalBtns.forEach((btn) => {
      const isSelected = btn.getAttribute('data-goal-btn') === state.goal;
      btn.setAttribute('aria-pressed', String(isSelected));
    });

    // Panel de intensidad (oculto en mantenimiento)
    if (state.goal === 'maintenance') {
      el.intensityContainer.hidden = true;
    } else {
      el.intensityContainer.hidden = false;
      const proto = GOAL_PROTOCOLS[state.goal];
      el.intensityTitle.textContent = proto.title;
      const activeLevel = proto.levels[state.intensity];
      const signPct = Math.round(activeLevel.pct * 100);
      el.intensityPctBadge.textContent =
        (signPct > 0 ? `+${signPct}%` : `−${Math.abs(signPct)}%`) + ' sobre mantenimiento';

      el.labelMild.textContent = proto.levels.mild.label;
      el.subMild.textContent = proto.levels.mild.sub;
      el.labelModerate.textContent = proto.levels.moderate.label;
      el.subModerate.textContent = proto.levels.moderate.sub;
      el.labelAggressive.textContent = proto.levels.aggressive.label;
      el.subAggressive.textContent = proto.levels.aggressive.sub;

      el.intensityBtns.forEach((btn) => {
        const isSelected = btn.getAttribute('data-intensity') === state.intensity;
        btn.setAttribute('aria-pressed', String(isSelected));
      });
    }

    // Hero Readout
    el.heroGoalKicker.textContent = data.kicker;
    el.outTargetKcal.textContent = formatInt(data.targetKcal);

    if (state.goal === 'maintenance') {
      el.outDeltaSummary.textContent = `Equilibrio exacto con tu gasto energético diario total (${formatInt(data.tdee)} kcal)`;
      el.outWeeklyBalance.textContent = '0 kcal';
      el.outWeeklyRate.textContent = '0.00 kg / sem';
    } else {
      const verb = data.dailyDelta < 0 ? 'bajo' : 'sobre';
      el.outDeltaSummary.textContent = `${formatSignedInt(data.dailyDelta)} kcal diarias (${verb} tu mantenimiento de ${formatInt(data.tdee)} kcal)`;
      el.outWeeklyBalance.textContent = `${formatSignedInt(data.weeklyDelta)} kcal`;
      const kgFormatted =
        data.weeklyKg > 0
          ? `+${data.weeklyKg.toFixed(2)} kg / sem`
          : `−${Math.abs(data.weeklyKg).toFixed(2)} kg / sem`;
      el.outWeeklyRate.textContent = kgFormatted;
    }
    el.outWater.textContent = `${data.waterLiters} L / día`;

    // Aviso de seguridad clínica
    const minRecommended = state.sex === 'male' ? 1500 : 1200;
    if (state.goal === 'deficit' && data.targetKcal < minRecommended) {
      el.safetyAlert.hidden = false;
      el.safetyAlert.innerHTML =
        `<strong>Nota nutricional:</strong> El objetivo calculado (${formatInt(data.targetKcal)} kcal) se sitúa por debajo del piso orientativo general de <strong>${formatInt(minRecommended)} kcal/día</strong> para ${state.sex === 'male' ? 'hombres' : 'mujeres'}. Considera elegir un déficit ligero o aumentar tu gasto por actividad física bajo supervisión profesional.`;
    } else if (state.goal === 'deficit' && data.targetKcal < data.bmr) {
      el.safetyAlert.hidden = false;
      el.safetyAlert.innerHTML =
        `<strong>Nota fisiológica:</strong> Tu ingesta objetivo (${formatInt(data.targetKcal)} kcal) es ligeramente inferior a tu Tasa Metabólica Basal (${formatInt(data.bmr)} kcal). Procura priorizar alimentos densos en micronutrientes y descanso adecuado.`;
    } else {
      el.safetyAlert.hidden = true;
      el.safetyAlert.textContent = '';
    }

    // Tabla comparativa de 4 escenarios
    el.outBmr.textContent = formatInt(data.bmr);
    el.outRefDeficit.textContent = formatInt(data.refDeficitKcal);
    el.outTdee.textContent = formatInt(data.tdee);
    el.outRefSurplus.textContent = formatInt(data.refSurplusKcal);

    const defPctNum = Math.abs(Math.round(data.refDeficitPct * 100));
    const surPctNum = Math.round(data.refSurplusPct * 100);
    el.cellDeficit.querySelector('.scenario-name').innerHTML =
      `<span class="dot dot-deficit"></span>Déficit (−${defPctNum}%)`;
    el.cellSurplus.querySelector('.scenario-name').innerHTML =
      `<span class="dot dot-surplus"></span>Volumen (+${surPctNum}%)`;

    el.cellDeficit.classList.toggle('is-active', state.goal === 'deficit');
    el.cellMaintenance.classList.toggle('is-active', state.goal === 'maintenance');
    el.cellSurplus.classList.toggle('is-active', state.goal === 'surplus');

    // Macronutrientes
    const m = data.macros;
    el.barProtein.style.width = `${m.pPct}%`;
    el.barCarbs.style.width = `${m.cPct}%`;
    el.barFat.style.width = `${m.fPct}%`;

    el.pctProtein.textContent = `${m.pPct}%`;
    el.gramsProtein.textContent = `${formatInt(m.proteinGrams)} g`;
    el.kcalProtein.textContent = `${formatInt(m.proteinKcal)} kcal · ${m.effectiveGPerKg} g/kg`;

    el.pctCarbs.textContent = `${m.cPct}%`;
    el.gramsCarbs.textContent = `${formatInt(m.carbGrams)} g`;
    el.kcalCarbs.textContent = `${formatInt(m.carbKcal)} kcal · Energía entreno`;

    el.pctFat.textContent = `${m.fPct}%`;
    el.gramsFat.textContent = `${formatInt(m.fatGrams)} g`;
    el.kcalFat.textContent = `${formatInt(m.fatKcal)} kcal · Soporte hormonal`;

    // Desglose por criterio individual
    const sexLabel = state.sex === 'male' ? 'Hombre' : 'Mujer';
    el.bdLabelWeight.textContent = `Aporte por Peso actual (${state.weight} kg)`;
    el.bdValWeight.textContent = `${formatSignedInt(data.components.weightPart)} kcal`;

    el.bdLabelHeight.textContent = `Aporte por Altura (${state.height} cm)`;
    el.bdValHeight.textContent = `${formatSignedInt(data.components.heightPart)} kcal`;

    el.bdLabelAge.textContent = `Ajuste por Edad (${state.age} años)`;
    el.bdValAge.textContent = `${formatSignedInt(data.components.agePart)} kcal`;

    el.bdLabelSex.textContent = `Ajuste por Sexo (${sexLabel})`;
    el.bdValSex.textContent = `${formatSignedInt(data.components.sexPart)} kcal`;
  }

  /**
   * Vincula un par deslizador + caja numérica con validación limpia
   */
  function bindMetricPair(sliderEl, inputEl, key, min, max, isFloat) {
    sliderEl.addEventListener('input', () => {
      const val = isFloat ? parseFloat(sliderEl.value) : parseInt(sliderEl.value, 10);
      state[key] = val;
      inputEl.value = String(val);
      render();
    });

    inputEl.addEventListener('input', () => {
      const raw = inputEl.value.trim();
      if (raw === '') return;
      const parsed = isFloat ? parseFloat(raw) : parseInt(raw, 10);
      if (Number.isNaN(parsed)) return;
      const clamped = clamp(parsed, min, max);
      state[key] = clamped;
      sliderEl.value = String(clamped);
      render();
    });

    inputEl.addEventListener('blur', () => {
      const parsed = isFloat ? parseFloat(inputEl.value) : parseInt(inputEl.value, 10);
      const safe = Number.isNaN(parsed) ? DEFAULTS[key] : clamp(parsed, min, max);
      state[key] = safe;
      inputEl.value = String(safe);
      sliderEl.value = String(safe);
      render();
    });
  }

  function initEvents() {
    // Sexo
    [el.sexMale, el.sexFemale].forEach((btn) => {
      btn.addEventListener('click', () => {
        state.sex = btn.getAttribute('data-sex');
        render();
      });
    });

    // Edad, Altura, Peso actual
    bindMetricPair(el.sliderAge, el.inputAge, 'age', 15, 90, false);
    bindMetricPair(el.sliderHeight, el.inputHeight, 'height', 130, 225, false);
    bindMetricPair(el.sliderWeight, el.inputWeight, 'weight', 35, 200, true);

    // Actividad física
    el.selectActivity.addEventListener('change', () => {
      state.activity = parseFloat(el.selectActivity.value);
      render();
    });

    // Fórmula metabólica
    el.selectFormula.addEventListener('change', () => {
      state.formula = el.selectFormula.value;
      render();
    });

    // Objetivo (Déficit / Mantenimiento / Volumen)
    el.goalBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.goal = btn.getAttribute('data-goal-btn');
        render();
      });
    });

    // Intensidad
    el.intensityBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.intensity = btn.getAttribute('data-intensity');
        render();
      });
    });

    // Restablecer valores iniciales
    el.btnReset.addEventListener('click', () => {
      Object.assign(state, DEFAULTS);
      el.inputAge.value = String(state.age);
      el.sliderAge.value = String(state.age);
      el.inputHeight.value = String(state.height);
      el.sliderHeight.value = String(state.height);
      el.inputWeight.value = String(state.weight);
      el.sliderWeight.value = String(state.weight);
      el.selectActivity.value = String(state.activity);
      el.selectFormula.value = state.formula;
      el.copyStatus.textContent = '';
      render();
    });

    // Copiar resumen en español al portapapeles
    el.btnCopyPlan.addEventListener('click', async () => {
      const data = calculateModel();
      const sexLabel = state.sex === 'male' ? 'Hombre' : 'Mujer';
      const summaryLines = [
        'RESUMEN DE REQUERIMIENTO CALÓRICO DIARIO',
        '----------------------------------------',
        `• Sexo: ${sexLabel} | Edad: ${state.age} años | Altura: ${state.height} cm | Peso actual: ${state.weight} kg`,
        `• Actividad física: ×${state.activity} | Ecuación: ${state.formula === 'harris' ? 'Harris-Benedict' : 'Mifflin-St Jeor'}`,
        `• Tasa Metabólica Basal (TMB): ${formatInt(data.bmr)} kcal/día`,
        `• Gasto de Mantenimiento (GET): ${formatInt(data.tdee)} kcal/día`,
        `• ${data.kicker}: ${formatInt(data.targetKcal)} kcal/día (${formatSignedInt(data.dailyDelta)} kcal/día)`,
        `• Macronutrientes sugeridos: Proteínas ${data.macros.proteinGrams} g | Carbohidratos ${data.macros.carbGrams} g | Grasas ${data.macros.fatGrams} g`,
        `• Hidratación base orientativa: ${data.waterLiters} L/día`
      ].join('\n');

      try {
        await navigator.clipboard.writeText(summaryLines);
        el.copyStatus.textContent = 'Resumen copiado al portapapeles';
      } catch (_err) {
        const temp = document.createElement('textarea');
        temp.value = summaryLines;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
        el.copyStatus.textContent = 'Resumen copiado al portapapeles';
      }

      setTimeout(() => {
        el.copyStatus.textContent = '';
      }, 3200);
    });
  }

  initEvents();
  render();
})();
