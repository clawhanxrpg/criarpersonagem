// ===== Línguas – módulo =====

// Conjuntos
export const COMMON_LANGS = [
  "Comum","Anânico","Élfico","Gigantês","Gnômico","Goblínico",
  "Merês","Reptiliano","Silvestre","Tânico","Órquico"
];
export const RARE_LANGS = [
  "Celestial","Diabólico","Dracônico","Primordial"
];
export const CLASS_SPEC = {
  // ...
  "Druida": { grant:["Druídico","Silvestre"] },
  // ...
};

// Por Raça
export const RACE_BASE = {
  "Anão":      { granted:["Comum","Anânico"] },
  "Elfo":      { granted:["Comum","Élfico"] },
  "Gnomo":     { granted:["Comum","Gnômico"] },
  "Goblin":    { granted:["Comum","Goblínico"] },
  "Humano":    { granted:["Comum"], bonus:{ common:1 } },
  "Meio-Elfo": { granted:["Comum","Élfico"], bonus:{ common:1 } },
  "Meio-Orc":  { granted:["Comum","Órquico"] },
  "Pequenino": { granted:["Comum"] }
};

// Bônus por Classe
export const CLASS_SPEC = {
  "Assassino":   { bonus:{ common:1 } },
  "Bárbaro":     { },
  "Bardo":       { bonus:{ common:4, rare:1 } },
  "Bruxo":       { pickOne:["Diabólico","Primordial","Silvestre"] },
  "Caçador":     { pickOneOrNone:["Celestial","Merês","Tânico","Diabólico","Dracônico","Primordial","Silvestre","Gigantês"] },
  "Druida":      { grant:["Druídico","Silvestre"] },
  "Cavaleiro":   { },
  "Explorador":  { bonus:{ common:2 } },
  "Feiticeiro":  { byAlignment:{ "Ordeiro":"Celestial","Neutro":"Primordial","Caótico":"Diabólico" } },
  "Guerreiro":   { },
  "Mago":        { bonus:{ common:2, rare:2 } },
  "Malandro":    { },
  "Pactário":    { pickOne:["Celestial","Diabólico","Dracônico","Primordial","Silvestre"] },
  "Paladino":    { pickOne:["Celestial","Diabólico"] },
  "Patrulheiro": { },
  "Sacerdote":   { pickOne:["Celestial","Diabólico","Primordial"] }
};

// ===== Regras =====
const dedupe = arr => [...new Set(arr)];
const toSet = arr => new Set(arr || []);

export function getRaceBaseLanguages(race){
  const r = RACE_BASE[race] || {granted:[]};
  return { granted: dedupe(r.granted || []), bonus: r.bonus || {} };
}
export function getClassBonusSpec(cls){
  return CLASS_SPEC[cls] || {};
}

export function computeLanguagePools({ race, cls, alignment, prey }){
  const raceInfo = getRaceBaseLanguages(race);
  const clsInfo  = getClassBonusSpec(cls);

  let granted = [...raceInfo.granted];
  let pickCommon = raceInfo.bonus?.common || 0;
  let pickRare   = raceInfo.bonus?.rare   || 0;

  if (clsInfo.grant) { granted.push(...clsInfo.grant); }
  if (clsInfo.bonus?.common) pickCommon += clsInfo.bonus.common;
  if (clsInfo.bonus?.rare)   pickRare   += clsInfo.bonus.rare;

  const optionalSets = [];
  if (clsInfo.byAlignment && alignment){
    const v = clsInfo.byAlignment[alignment];
    if (v) granted.push(v); // Feiticeiro
  }
  if (clsInfo.pickOne)       optionalSets.push({ type:"one-of", pool: clsInfo.pickOne });
  if (clsInfo.pickOneOrNone) optionalSets.push({ type:"one-of-or-none", pool: clsInfo.pickOneOrNone });
  if (cls === "Caçador" && prey){
    // (gancho futuro) filtrar pool por presa
  }

  granted = dedupe(granted);
  const exclude = toSet(granted);
  const commonPool = COMMON_LANGS.filter(l => !exclude.has(l));
  const rarePool   = RARE_LANGS.filter(l => !exclude.has(l));

  return { granted, pickCommon, pickRare, pools:{ common:commonPool, rare:rarePool }, optionalSets };
}

export function applyChoices(state, { common=[], rare=[], optional=[] }){
  const out = new Set(state.granted);
  const validCommon = common.filter(l => COMMON_LANGS.includes(l) && !out.has(l)).slice(0, state.pickCommon);
  const validRare   = rare.filter(l   => RARE_LANGS.includes(l)   && !out.has(l)).slice(0, state.pickRare);
  validCommon.forEach(l => out.add(l));
  validRare.forEach(l => out.add(l));

  state.optionalSets?.forEach((opt, idx) => {
    const choice = optional[idx];
    if (!choice && opt.type === "one-of-or-none") return;
    if (opt.type === "one-of" && opt.pool.includes(choice)) out.add(choice);
    if (opt.type === "one-of-or-none" && opt.pool.includes(choice)) out.add(choice);
  });

  return Array.from(out);
}
